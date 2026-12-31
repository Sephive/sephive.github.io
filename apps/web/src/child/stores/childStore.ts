import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db, openDatabase } from '../../db'
import { DataFetchError, fetchAssignment, fetchPublicCatalog } from '../../shared/services/dataClient'
import {
  addCustomTask,
  deleteCustomTask,
  listCustomTasks,
  mergeCustomTasks,
  updateCustomTask,
  type CustomTaskInput,
} from '../../shared/services/customTaskService'
import {
  cacheAssignment,
  completeTask,
  getActiveSession,
  getCachedAssignment,
  getProgressMap,
  getStudyStats,
  pauseLearning,
  recoverOpenSessions,
  resumeLearning,
  startLearning,
  stopLearning,
  syncAssignmentProgress,
} from '../../shared/services/learningService'
import { applyPenalty, getPointsSummary, redeemCustomReward, redeemReward, revokePenalty } from '../../shared/services/pointsService'
import { getOpenPlaySession } from '../../shared/services/playSessionService'
import { loadChildSettings, saveFocusPreference, saveNickname } from '../../shared/services/settingsService'
import type {
  AssignmentFile,
  AssignmentItem,
  ChildSettings,
  LearningSession,
  PlaySession,
  PointsRulesFile,
  RewardItem,
  RewardsFile,
  SubjectsFile,
  TaskProgress,
} from '../../shared/types/models'
import { todayDate } from '../../shared/utils/datetime'
import { defaultPointsRules, defaultSubjects } from '../../shared/utils/validate'
import { sessionElapsedSeconds } from '../../shared/utils/timer'

export const useChildStore = defineStore('child', () => {
  const ready = ref(false)
  const loading = ref(false)
  const error = ref('')
  const notice = ref('')
  const offline = ref(false)
  const date = ref(todayDate())
  const assignment = ref<AssignmentFile | null>(null)
  let published: AssignmentFile | null = null
  let missingPublished = ''
  const subjects = ref<SubjectsFile>(defaultSubjects())
  const rewards = ref<RewardsFile>({ schema_version: 1, updated_at: '', items: [] })
  const rules = ref<PointsRulesFile>(defaultPointsRules())
  const progressMap = ref<Record<string, TaskProgress>>({})
  const settings = ref<ChildSettings>({
    nickname: '小朋友',
    firstUsedAt: '',
    dataVersion: 1,
    preferFocusMode: false,
    lastBackupAt: null,
  })
  const points = ref<Awaited<ReturnType<typeof getPointsSummary>>>({
    balance: 0,
    earned: 0,
    spent: 0,
    penalized: 0,
    penalties: [],
    ledger: [],
  })
  const activeSession = ref<LearningSession | null>(null)
  const nowTick = ref(Date.now())
  const stats = ref<Awaited<ReturnType<typeof getStudyStats>> | null>(null)
  const redemptions = ref<Awaited<ReturnType<typeof loadRedemptions>>>([])
  const playSession = ref<PlaySession | null>(null)

  const tasks = computed(() =>
    (assignment.value?.items || [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order),
  )

  const taskGroups = computed(() => {
    const enabledSubjects = subjects.value.items
      .filter((item) => item.enabled)
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
    const known = new Set(enabledSubjects.map((item) => item.id))
    const groups = enabledSubjects.map((subject) => ({
      subject,
      tasks: tasks.value.filter((task) => task.subject === subject.id),
    }))
    const extras = tasks.value.filter((task) => !known.has(task.subject))
    if (extras.length) {
      groups.push({
        subject: { id: 'unknown', name: '其他任务', icon: '📘', sort_order: 99, enabled: true },
        tasks: extras,
      })
    }
    return groups.filter((group) => group.tasks.length > 0)
  })

  const completedCount = computed(() => tasks.value.filter((task) => progressMap.value[task.id]?.status === 'completed').length)
  const todayEarned = computed(() =>
    points.value.ledger
      .filter((entry) => entry.type === 'earn' && entry.created_at.slice(0, 10) === date.value)
      .reduce((sum, entry) => sum + entry.points, 0),
  )
  const liveSeconds = computed(() => (activeSession.value ? sessionElapsedSeconds(activeSession.value, nowTick.value) : 0))

  function subjectName(id: string) {
    return subjects.value.items.find((item) => item.id === id)?.name || id
  }

  function subjectIcon(id: string) {
    return subjects.value.items.find((item) => item.id === id)?.icon || '📘'
  }

  async function loadRedemptions() {
    return db.rewardsRedemptions.orderBy('redeemed_at').reverse().toArray()
  }

  async function refreshLocal() {
    const custom = await listCustomTasks(date.value)
    const merged = mergeCustomTasks(date.value, published, custom)
    if (merged && custom.length) await syncAssignmentProgress({ ...merged, items: custom })
    assignment.value = merged
    if (missingPublished) {
      if (custom.length && error.value === missingPublished) error.value = ''
      else if (!custom.length && !error.value) error.value = missingPublished
    }
    progressMap.value = assignment.value ? await getProgressMap(assignment.value.date) : {}
    points.value = await getPointsSummary()
    activeSession.value = (await getActiveSession()) || null
    stats.value = await getStudyStats(date.value)
    redemptions.value = await loadRedemptions()
    playSession.value = await getOpenPlaySession()
    settings.value = await loadChildSettings()
  }

  async function loadPublicData() {
    try {
      const catalog = await fetchPublicCatalog()
      subjects.value = catalog.subjects
      rewards.value = catalog.rewards
      rules.value = catalog.pointsRules
    } catch (err) {
      notice.value = err instanceof Error ? err.message : '公共配置读取失败，已使用默认规则'
    }
  }

  async function loadAssignment(targetDate = date.value, silent = false) {
    if (!silent) loading.value = true
    error.value = ''
    try {
      await loadPublicData()
      const remote = await fetchAssignment(targetDate)
      await cacheAssignment(remote)
      published = remote
      missingPublished = ''
      offline.value = false
      await syncAssignmentProgress(remote)
    } catch (err) {
      const cached = await getCachedAssignment(targetDate)
      if (cached) {
        published = cached
        missingPublished = ''
        offline.value = true
        await syncAssignmentProgress(cached)
        notice.value = '当前使用最近一次成功读取的作业，学习记录仍保存在本机。'
      } else {
        published = null
        error.value = err instanceof Error ? err.message : '今日作业读取失败'
        missingPublished = err instanceof DataFetchError && err.status === 404 ? error.value : ''
      }
    } finally {
      loading.value = false
      await refreshLocal()
    }
  }

  async function init() {
    try {
      await openDatabase()
      settings.value = await loadChildSettings()
      await recoverOpenSessions()
      await loadPublicData()
      await loadAssignment(date.value)
      ready.value = true
    } catch (err) {
      error.value = err instanceof Error ? err.message : '孩子端初始化失败'
    }
  }

  async function saveCustomTask(input: CustomTaskInput, id?: string) {
    const task = id ? await updateCustomTask(id, input) : await addCustomTask(date.value, input)
    notice.value = `${id ? '已修改' : '已添加'}临时作业：${task.title}`
    await refreshLocal()
  }

  async function removeCustomTask(id: string) {
    await deleteCustomTask(id)
    notice.value = '已删除这项临时作业'
    await refreshLocal()
  }

  async function startTask(task: AssignmentItem, focusMode = settings.value.preferFocusMode) {
    error.value = ''
    try {
      activeSession.value = await startLearning({ date: date.value, task, focusMode })
      await refreshLocal()
    } catch (err) {
      error.value = err instanceof Error ? err.message : '开始学习失败'
      throw err
    }
  }

  async function pauseTask() {
    activeSession.value = await pauseLearning()
    await refreshLocal()
  }

  async function resumeTask() {
    activeSession.value = await resumeLearning()
    await refreshLocal()
  }

  async function endTask() {
    const result = await stopLearning(rules.value)
    notice.value = result.focusAwarded ? `专注奖励 +${result.focusAwarded} 积分` : '本次学习已结束'
    await refreshLocal()
  }

  async function finishTask(task: AssignmentItem) {
    if (!assignment.value) return
    const result = await completeTask({
      date: date.value,
      task,
      assignment: assignment.value,
      rules: rules.value,
    })
    if (result.alreadyCompleted) {
      notice.value = '这项任务已经完成，不会重复发放积分。'
    } else {
      const parts = [`任务完成 +${result.taskPoints} 积分`]
      if (result.dailyPoints) parts.push(`今日全勤 +${result.dailyPoints}`)
      if (result.focusPoints) parts.push(`专注奖励 +${result.focusPoints}`)
      notice.value = parts.join('，')
    }
    await refreshLocal()
  }

  async function redeem(reward: RewardItem) {
    await redeemReward(reward)
    notice.value = `已兑换：${reward.name}`
    await refreshLocal()
  }

  async function redeemCustom(options: { name: string; points: number }) {
    await redeemCustomReward(options)
    notice.value = `已兑换：${options.name.trim()}`
    await refreshLocal()
  }

  async function penalize(options: { presetId: string; reason: string; points: number }) {
    await applyPenalty(options)
    await refreshLocal()
  }

  async function cancelPenalty(ledgerId: string) {
    await revokePenalty(ledgerId)
    await refreshLocal()
  }

  async function updateNickname(nickname: string) {
    await saveNickname(nickname)
    settings.value = await loadChildSettings()
  }

  async function updateFocusPreference(value: boolean) {
    await saveFocusPreference(value)
    settings.value = await loadChildSettings()
  }

  function tick() {
    nowTick.value = Date.now()
  }

  return {
    ready,
    loading,
    error,
    notice,
    offline,
    date,
    assignment,
    subjects,
    rewards,
    rules,
    progressMap,
    settings,
    points,
    activeSession,
    stats,
    redemptions,
    playSession,
    nowTick,
    tasks,
    taskGroups,
    completedCount,
    todayEarned,
    liveSeconds,
    subjectName,
    subjectIcon,
    init,
    loadAssignment,
    refreshLocal,
    saveCustomTask,
    removeCustomTask,
    startTask,
    pauseTask,
    resumeTask,
    endTask,
    finishTask,
    redeem,
    redeemCustom,
    penalize,
    cancelPenalty,
    updateNickname,
    updateFocusPreference,
    tick,
  }
})
