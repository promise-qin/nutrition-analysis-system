// 布局壳迁移 ProLayout（2026-12-25 用户拍板）：外观偏好 store——承载官方
// SettingDrawer 的全部设置项持久化（localStorage 键 'appearance'，单 JSON 对象）。
// 形态镜像 theme/index.ts（模块级单例，React 订阅经 hooks/use-appearance.ts
// 的 useSyncExternalStore 薄封装，001 T11 同款纪律），新增字段只扩 Appearance
// 类型与 DEFAULTS，不另起炉灶。
// navTheme 不在此重复存储深浅态——深/浅/跟随系统仍由 theme store 独占管理
// （SettingDrawer 的 realDark 开关走桥接函数 changeNavTheme 映射到 theme store）。

/** 外观偏好 localStorage 键 */
export const APPEARANCE_STORAGE_KEY = 'appearance';

/** SettingDrawer 可持久化设置项（ProSettings 子集——本仓实际开放的键） */
export interface Appearance {
  /** 布局模式：side 侧边 | top 顶部 | mix 混合（SettingDrawer 三态） */
  layout: 'side' | 'top' | 'mix';
  /** 内容宽度：Fluid 流式 | Fixed 定宽（仅 top/mix 布局生效） */
  contentWidth: 'Fluid' | 'Fixed';
  /** 固定页头（sticky header） */
  fixedHeader: boolean;
  /** 固定侧栏（sticky sider） */
  fixSiderbar: boolean;
  /** 主色（SettingDrawer 色板选择；默认值 = tokens.ts seed.colorPrimary） */
  colorPrimary: string;
  /** 色弱模式（全局滤镜） */
  colorWeak: boolean;
  /** 水印开关 */
  watermark: boolean;
}

/** 默认值（与 002 设计基线一致：side 布局、流式、双 sticky、蓝主色） */
export const DEFAULT_APPEARANCE: Appearance = {
  layout: 'side',
  contentWidth: 'Fluid',
  fixedHeader: true,
  fixSiderbar: true,
  colorPrimary: '#1677FF',
  colorWeak: false,
  watermark: false,
};

/** SettingDrawer 官方色板（A1/A2/A3 + antd 官方默认五色——002 调色候选并入） */
export const COLOR_LIST: { key: string; color: string; title?: string }[] = [
  { key: '1677FF', color: '#1677FF' }, // A0 默认（antd 官方蓝）
  { key: '13C2C2', color: '#13C2C2' }, // A1 青（002 调色候选）
  { key: '722ED1', color: '#722ED1' }, // A2 紫
  { key: '2F54EB', color: '#2F54EB' }, // A3 深蓝（002 调色候选）
  { key: '52C41A', color: '#52C41A' },
  { key: 'FA8C16', color: '#FA8C16' },
  { key: 'EB2F96', color: '#EB2F96' },
];

const listeners = new Set<() => void>();

function detectInitialAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw === null) return { ...DEFAULT_APPEARANCE };
    const parsed = JSON.parse(raw) as Partial<Appearance>;
    // 逐键白名单合并（无效/缺省键回落默认值——theme store 无效值兜底同款纪律）
    const merged: Appearance = { ...DEFAULT_APPEARANCE };
    for (const key of Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]) {
      const value = parsed[key];
      if (value !== undefined) {
        // 逐键运行时形状校验后按字面键赋值（JSON 来源不可信；分支赋值避免
        // 记录类型整体转换）
        if (key === 'layout') {
          merged.layout = value as Appearance['layout'];
        } else if (key === 'contentWidth') {
          merged.contentWidth = value as Appearance['contentWidth'];
        } else if (key === 'fixedHeader') {
          merged.fixedHeader = value as boolean;
        } else if (key === 'fixSiderbar') {
          merged.fixSiderbar = value as boolean;
        } else if (key === 'colorPrimary') {
          merged.colorPrimary = value as string;
        } else if (key === 'colorWeak') {
          merged.colorWeak = value as boolean;
        } else if (key === 'watermark') {
          merged.watermark = value as boolean;
        }
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

let appearance: Appearance = detectInitialAppearance();

export function getAppearance(): Appearance {
  return appearance;
}

export function subscribeAppearance(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function changeAppearance(next: Partial<Appearance>): void {
  appearance = { ...appearance, ...next };
  localStorage.setItem(
    APPEARANCE_STORAGE_KEY,
    JSON.stringify(appearance),
  );
  listeners.forEach((listener) => listener());
}
