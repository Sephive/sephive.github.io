import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { fetchAssignment, fetchPublicCatalog } from '../../shared/services/dataClient'
import type { AssignmentFile, AssignmentItem, PointsRulesFile, RewardItem, RewardsFile, SubjectsFile } from '../../shared/types/models'
import { nowIso, shiftDate, todayDate } from '../../shared/utils/datetime'
import { createTaskId, nextSubjectSequence } from '../../shared/utils/ids'
import { defaultPointsRules, defaultSubjects, validateAssignment, validatePointsRules, validateRewards, validateSubjects } from '../../shared/utils/validate'

const DRAFT_PREFIX = 'kidpal-parent-draft:'

function emptyAssignment(date: string): AssignmentFile {
  return {
    schema_version: 1,
    date,
    updated_at: nowIso(),
    items: [],
  }
}

function showAllTasks(file: AssignmentFile): AssignmentFile {
  return {
    ...file,
    items: file.items.map((item) => ({ ...item, enabled: true })),
  }
}

function readDraft<T>(key: string): T | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export const useParentStore = defineStore('parent', () => {
  const date = ref(todayDate())
  const assignment = ref<AssignmentFile>(emptyAssignment(date.value))
  const subjects = ref<SubjectsFile>(defaultSubjects())
  const rewards = ref<RewardsFile>({ schema_version: 1, updated_at: nowIso(), items: [] })
  const rules = ref<PointsRulesFile>(defaultPointsRules())
  const notice = ref('')
  const error = ref('')
  const source = ref<'draft' | 'remote' | 'empty'>('empty')

  const sortedItems = computed(() => assignment.value.items.slice().sort((a, b) => a.sort_order - b.sort_order))

  const subjectGroups = computed(() => {
    const enabledSubjects = subjects.value.items
      .filter((item) => item.enabled)
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
    return enabledSubjects.map((subject) => ({
      subject,
      tasks: sortedItems.value.filter((item) => item.subject === subject.id),
    }))
  })

  function persistDraft() {
    assignment.value.updated_at = nowIso()
    localStorage.setItem(`${DRAFT_PREFIX}${date.value}`, JSON.stringify(assignment.value))
    source.value = 'draft'
  }

  async function loadDate(target = date.value) {
    date.value = target
    error.value = ''
    const draft = readDraft<AssignmentFile>(`${DRAFT_PREFIX}${target}`)
    if (draft) {
      assignment.value = showAllTasks(validateAssignment(draft, target))
      source.value = 'draft'
      return
    }
    try {
      assignment.value = showAllTasks(await fetchAssignment(target))
      source.value = 'remote'
    } catch {
      assignment.value = emptyAssignment(target)
      source.value = 'empty'
    }
  }

  async function init() {
    try {
      const catalog = await fetchPublicCatalog()
      subjects.value = catalog.subjects
      rewards.value = catalog.rewards
      rules.value = catalog.pointsRules
    } catch (err) {
      notice.value = err instanceof Error ? `${err.message}，已载入本地默认配置` : '已载入本地默认配置'
    }
    const savedSubjects = readDraft<SubjectsFile>('kidpal-parent-subjects')
    const savedRewards = readDraft<RewardsFile>('kidpal-parent-rewards')
    const savedRules = readDraft<PointsRulesFile>('kidpal-parent-rules')
    if (savedSubjects) subjects.value = validateSubjects(savedSubjects)
    if (savedRewards) rewards.value = validateRewards(savedRewards)
    if (savedRules) rules.value = validatePointsRules(savedRules)
    await loadDate(todayDate())
  }

  function addTask(subjectOrInput?: string | Partial<AssignmentItem>) {
    const input = typeof subjectOrInput === 'string' ? { subject: subjectOrInput } : subjectOrInput || {}
    const subject = input.subject || subjects.value.items.find((item) => item.enabled)?.id || 'other'
    const sequence = nextSubjectSequence(assignment.value.items.map((item) => item.id), date.value, subject)
    const subjectName = subjects.value.items.find((item) => item.id === subject)?.name || '学习'
    const item: AssignmentItem = {
      id: createTaskId(date.value, subject, sequence),
      title: input.title?.trim() || `${subjectName}任务 ${sequence}`,
      subject,
      description: input.description || '',
      estimated_minutes: input.estimated_minutes && input.estimated_minutes > 0 ? input.estimated_minutes : 20,
      points: input.points ?? (input.priority === 'high' ? rules.value.priority_task_points : rules.value.normal_task_points),
      priority: input.priority === 'high' ? 'high' : 'normal',
      sort_order: assignment.value.items.length + 1,
      enabled: true,
    }
    assignment.value.items.push(item)
    persistDraft()
    return item
  }

  function updateTask(id: string, patch: Partial<AssignmentItem>) {
    const item = assignment.value.items.find((task) => task.id === id)
    if (!item) return
    Object.assign(item, patch)
    item.enabled = true
    persistDraft()
  }

  function removeTask(id: string) {
    assignment.value.items = assignment.value.items.filter((task) => task.id !== id)
    assignment.value.items.forEach((task, index) => {
      task.sort_order = index + 1
    })
    persistDraft()
  }

  function moveTask(id: string, direction: -1 | 1) {
    const current = assignment.value.items.find((task) => task.id === id)
    if (!current) return
    const items = sortedItems.value.filter((task) => task.subject === current.subject)
    const index = items.findIndex((task) => task.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= items.length) return
    const swap = items[target]
    const currentOrder = current.sort_order
    current.sort_order = swap.sort_order
    swap.sort_order = currentOrder
    persistDraft()
  }

  async function copyYesterday() {
    const yesterday = shiftDate(date.value, -1)
    try {
      const previous = readDraft<AssignmentFile>(`${DRAFT_PREFIX}${yesterday}`) || (await fetchAssignment(yesterday))
      assignment.value = {
        schema_version: 1,
        date: date.value,
        updated_at: nowIso(),
        items: previous.items.map((item, index) => ({
          ...item,
          id: createTaskId(date.value, item.subject, index + 1),
          sort_order: index + 1,
          enabled: true,
        })),
      }
      persistDraft()
      notice.value = `已复制 ${yesterday} 的作业，并生成新的任务 ID`
    } catch {
      error.value = '没有找到上一天的作业，无法复制'
    }
  }

  function assignmentJson() {
    return validateAssignment({
      ...assignment.value,
      date: date.value,
      updated_at: nowIso(),
      items: sortedItems.value.map((item, index) => ({ ...item, sort_order: index + 1, enabled: true })),
    }, date.value)
  }

  function markAssignmentSaved(saved: AssignmentFile) {
    assignment.value = showAllTasks(saved)
    localStorage.removeItem(`${DRAFT_PREFIX}${date.value}`)
    source.value = 'remote'
  }

  function rememberSubjectsDraft() {
    subjects.value.updated_at = nowIso()
    localStorage.setItem('kidpal-parent-subjects', JSON.stringify(subjects.value))
  }

  function rememberRewardsDraft() {
    rewards.value.updated_at = nowIso()
    localStorage.setItem('kidpal-parent-rewards', JSON.stringify(rewards.value))
  }

  function rememberRulesDraft() {
    rules.value.updated_at = nowIso()
    localStorage.setItem('kidpal-parent-rules', JSON.stringify(rules.value))
  }

  function markSubjectsSaved(saved: SubjectsFile) {
    subjects.value = saved
    localStorage.removeItem('kidpal-parent-subjects')
  }

  function markRewardsSaved(saved: RewardsFile) {
    rewards.value = saved
    localStorage.removeItem('kidpal-parent-rewards')
  }

  function markRulesSaved(saved: PointsRulesFile) {
    rules.value = saved
    localStorage.removeItem('kidpal-parent-rules')
  }

  function addReward() {
    const item: RewardItem = {
      id: `reward-${Date.now()}`,
      name: '新奖励',
      description: '',
      category: 'family',
      points: 50,
      enabled: true,
      sort_order: rewards.value.items.length + 1,
    }
    rewards.value.items.push(item)
    rememberRewardsDraft()
  }

  return {
    date,
    assignment,
    subjects,
    rewards,
    rules,
    notice,
    error,
    source,
    sortedItems,
    subjectGroups,
    init,
    loadDate,
    addTask,
    updateTask,
    removeTask,
    moveTask,
    copyYesterday,
    assignmentJson,
    persistDraft,
    markAssignmentSaved,
    rememberSubjectsDraft,
    rememberRewardsDraft,
    rememberRulesDraft,
    markSubjectsSaved,
    markRewardsSaved,
    markRulesSaved,
    addReward,
  }
})
