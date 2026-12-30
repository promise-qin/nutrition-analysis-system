<!-- 营养业务模块占位页共享骨架——004 T10（FR-011/012）
     使用方式：各模块薄壳 index.vue 引用本组件并传 title/desc props；
     将来真实页面开发时逐个覆盖薄壳，引用递减至 0 后本组件一并删除。 -->
<script lang="ts" setup>
defineOptions({ name: 'ModulePlaceholder' })

const props = defineProps<{
  /** i18n key：模块名 */
  title: string
  /** i18n key：模块能力域说明 */
  desc: string
}>()

const { t } = useI18n()
const router = useRouter()

const backHome = () => router.push({ name: 'Index' })
</script>

<template>
  <div class="module-placeholder">
    <ElCard shadow="never">
      <div class="module-placeholder__title">{{ t(props.title) }}</div>
      <ElEmpty :description="t('nutrition.moduleBuilding')" :image-size="160">
        <div class="module-placeholder__desc">{{ t(props.desc) }}</div>
        <ElButton type="primary" @click="backHome">
          {{ t('nutrition.backHome') }}
        </ElButton>
      </ElEmpty>
    </ElCard>
  </div>
</template>

<style lang="scss" scoped>
.module-placeholder {
  &__title {
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    color: var(--el-text-color-primary);
  }

  &__desc {
    max-width: 480px;
    margin: 0 auto;
    font-size: 14px;
    line-height: 22px;
    color: var(--el-text-color-secondary);
  }
}
</style>
