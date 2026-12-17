import type { DeptSimpleRespVO, MenuSimpleRespVO } from '../../api';

// 001 T8：菜单/部门树构建纯函数（plan D8——官方 RoleAssignMenuForm/
// RoleDataPermissionForm 的 handleTree 等价物）。MenuSimpleRespVO
// {id,name,parentId,type} 与 DeptSimpleRespVO {id,name,parentId} 公共
// 三字段同构（type 仅菜单有，消费侧不用——复审 P3-1 核正），单实现两处
// 消费（user-form.tsx 的 buildDeptTree 为先例，本函数为对偶收敛）。
// 树节点 key 转 string——antd Tree onCheck 回调 key 为 Key 联合类型，
// string 全集保证提交前 Number() 转换单点可控。

/** 精简 VO 公共形状（两契约同构——结构类型联合收窄） */
type SimpleNodeVO = MenuSimpleRespVO | DeptSimpleRespVO;

/** antd Tree treeData 节点（checkable 勾选场景） */
export interface TreeCheckNode {
  key: string;
  title: string;
  children?: TreeCheckNode[];
}

/**
 * 扁平列表 → antd Tree treeData（Map 单遍法：先建节点映射，再按 parentId
 * 挂接；parentId=0 视为根——官方 handleTree 同口径）。
 * 返回树 + 叶子节点 key 全集（回显时 checkedKeys 只喂叶子——父节点勾/半选
 * 态由 antd 父子联动自动计算，直接喂父 key 会连带勾上全部子节点）。
 */
export function buildSimpleTree(list: SimpleNodeVO[]): {
  tree: TreeCheckNode[];
  leafKeys: string[];
} {
  const nodeMap = new Map<number, TreeCheckNode>();
  for (const item of list) {
    nodeMap.set(item.id, { key: String(item.id), title: item.name });
  }
  const leafKeys: string[] = [];
  const roots: TreeCheckNode[] = [];
  for (const item of list) {
    const node = nodeMap.get(item.id);
    if (node === undefined) {
      continue;
    }
    const parent = item.parentId === 0 ? undefined : nodeMap.get(item.parentId);
    if (parent === undefined) {
      roots.push(node);
    } else {
      parent.children = [...(parent.children ?? []), node];
    }
  }
  // 叶子收集在挂接完成后（children 定型）
  const collectLeaves = (nodes: TreeCheckNode[]) => {
    for (const node of nodes) {
      if (node.children === undefined || node.children.length === 0) {
        leafKeys.push(node.key);
      } else {
        collectLeaves(node.children);
      }
    }
  };
  collectLeaves(roots);
  return { tree: roots, leafKeys };
}

/** 收集树全部节点 key（全选/全展开开关用） */
export function collectTreeKeys(nodes: TreeCheckNode[]): string[] {
  const keys: string[] = [];
  const collect = (list: TreeCheckNode[]) => {
    for (const node of list) {
      keys.push(node.key);
      if (node.children !== undefined) {
        collect(node.children);
      }
    }
  };
  collect(nodes);
  return keys;
}

/**
 * 收集提交集：勾选节点 + 有勾选后代的全部祖先（= antd 非严格模式
 * checked ∪ halfChecked——官方 getCheckedKeys(false)+getHalfCheckedKeys()
 * 合并的等价物；提交时从树+勾选态直接计算，不依赖 onCheck 事件累积——
 * 用户未触碰树直接确定时半选父节点不丢失）。
 */
export function gatherSubmitKeys(
  nodes: TreeCheckNode[],
  checkedSet: Set<string>,
  out: string[],
): boolean {
  let any = false;
  for (const node of nodes) {
    const childAny =
      node.children === undefined
        ? false
        : gatherSubmitKeys(node.children, checkedSet, out);
    if (checkedSet.has(node.key) || childAny) {
      out.push(node.key);
      any = true;
    }
  }
  return any;
}
