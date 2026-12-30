import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: () => import('../shared/pages/HomePage.vue') },
    {
      path: '/child',
      component: () => import('../child/pages/ChildLayout.vue'),
      children: [
        { path: '', name: 'child-home', component: () => import('../child/pages/ChildHomePage.vue') },
        { path: 'task/:taskId', name: 'child-task', component: () => import('../child/pages/ChildTaskPage.vue') },
        { path: 'progress', name: 'child-progress', component: () => import('../child/pages/ChildProgressPage.vue') },
        { path: 'scores', name: 'child-scores', component: () => import('../child/pages/ChildScoresPage.vue') },
        { path: 'rewards', name: 'child-rewards', component: () => import('../child/pages/ChildRewardsPage.vue') },
        { path: 'play', name: 'child-play', component: () => import('../child/pages/ChildPlayPage.vue') },
        { path: 'play/:gameId', name: 'child-play-game', component: () => import('../child/pages/ChildPlayPage.vue') },
        { path: 'settings', name: 'child-settings', component: () => import('../child/pages/ChildSettingsPage.vue') },
      ],
    },
    {
      path: '/parent',
      component: () => import('../parent/pages/ParentLayout.vue'),
      children: [
        { path: '', name: 'parent-home', component: () => import('../parent/pages/ParentHomePage.vue') },
        { path: 'assignments', name: 'parent-assignments', component: () => import('../parent/pages/ParentAssignmentsPage.vue') },
        { path: 'history', name: 'parent-history', component: () => import('../parent/pages/ParentHistoryPage.vue') },
        { path: 'subjects', name: 'parent-subjects', component: () => import('../parent/pages/ParentSubjectsPage.vue') },
        { path: 'points', name: 'parent-points', component: () => import('../parent/pages/ParentPointsPage.vue') },
        { path: 'rewards', name: 'parent-rewards', component: () => import('../parent/pages/ParentRewardsPage.vue') },
        { path: 'publish', name: 'parent-publish', component: () => import('../parent/pages/ParentPublishPage.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

export default router
