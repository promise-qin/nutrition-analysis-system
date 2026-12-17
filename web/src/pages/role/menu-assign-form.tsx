import { useEffect, useMemo, useState } from 'react';
import { App, Checkbox, Form, Input, Modal, Space, Tree, theme } from 'antd';
import type { Key } from 'react';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { MenuSimpleRespVO, RoleRespVO } from '../../api';
import {
  buildSimpleTree,
  collectTreeKeys,
  gatherSubmitKeys,
} from './tree-utils';

// 001 T8：菜单权限分配弹窗（plan D8——官方 RoleAssignMenuForm.vue 同形态）。
// 提交口径：勾选集 + 有勾选后代的祖先（半选父节点入库——官方
// getCheckedKeys(false)+getHalfCheckedKeys() 合并的等价物；提交时从树+
// 勾选态纯函数计算（gatherSubmitKeys），不依赖 onCheck 事件累积——用户
// 未触碰树直接确定时半选父节点不丢失）。后端 assignRoleMenu 全量 diff
// 存储，提交完整集合即可。
// 回显口径：checkedKeys 只喂叶子节点（父节点勾/半选态由 antd 父子联动
// 自动计算——直接喂父 key 会连带勾上全部子节点）。
// 数据加载在独立子组件（条件渲染 + 卸载即重置——assign-role-form.tsx 先例，
// 规避 react-hooks/set-state-in-effect：回显不做"effect 内 setState 同步
// 初始值"，而以派生态 userChecked ?? leafChecked 呈现）。

function MenuAssignFormInner({
  target,
  onSuccess,
  onClose,
}: {
  target: RoleRespVO;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [userChecked, setUserChecked] = useState<Key[] | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  // 菜单树：SWR 承载非分页数据（T4 数据分工）；target 存在才拉取
  const { data: menuList } = useSwr<MenuSimpleRespVO[]>(
    target === undefined ? null : '/system/menu/simple-list',
  );
  const { tree, leafKeys } = useMemo(
    () => buildSimpleTree(menuList ?? []),
    [menuList],
  );

  // 回显：list-role-menus 返回勾选集（number[]）
  const [assignedIds, setAssignedIds] = useState<number[] | null | undefined>(
    undefined,
  );
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const ids = await request<number[]>(
          '/system/permission/list-role-menus',
          { params: { roleId: target.id } },
        );
        if (!cancelled) {
          setAssignedIds(ids);
        }
      } catch {
        if (!cancelled) {
          setAssignedIds(null); // 加载失败：空树态呈现，toast 已由 client 层报
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [target.id]);

  // 回显派生：只保留叶子（antd 联动自动算出父勾/半选态）；树与勾选集
  // 双就绪才落回显（leafKeys 依赖树数据，assignedIds 依赖请求）
  const leafSet = useMemo(() => new Set(leafKeys), [leafKeys]);
  const leafChecked = useMemo(() => {
    if (assignedIds === undefined || assignedIds === null) {
      return [];
    }
    return assignedIds.map(String).filter((k) => leafSet.has(k));
  }, [assignedIds, leafSet]);

  const allKeys = useMemo(() => collectTreeKeys(tree), [tree]);

  // 受控展开：数据到达时展开全部（defaultExpandAll 仅首渲染计算——SWR
  // 异步数据下 keyEntities 为空时算出空集，属 rc-tree 实现语义，复审 P2-1
  // 源码分析核正）；用户折叠后不再自动展开（userExpanded 覆盖派生）
  const [userExpanded, setUserExpanded] = useState<Key[] | undefined>(
    undefined,
  );
  const expandedKeys: Key[] = userExpanded ?? allKeys;

  // 勾选态：用户未触碰时为派生回显，触碰后为用户集（覆盖）
  const checkedKeys: Key[] = userChecked ?? leafChecked;

  const checkedKeySet = useMemo(
    () => new Set(checkedKeys.map(String)),
    [checkedKeys],
  );

  // 数据就绪防护：树未加载/回显在途或失败时禁止提交——空集提交会清光
  // 角色全部菜单绑定（后端 assignRoleMenu 全量 diff 语义；回显失败 toast
  // 已报，用户取消重开即可）
  const ready =
    tree.length > 0 && assignedIds !== undefined && assignedIds !== null;

  const handleOk = async () => {
    if (!ready) {
      return;
    }
    setSubmitting(true);
    try {
      // 提交集：勾选 + 有勾选后代的祖先（半选父节点入库，纯函数计算）
      const submitKeys: string[] = [];
      gatherSubmitKeys(tree, checkedKeySet, submitKeys);
      await request('/system/permission/assign-role-menu', {
        method: 'POST',
        body: { roleId: target.id, menuIds: submitKeys.map(Number) },
      });
      message.success('分配成功');
      onSuccess();
      onClose();
    } catch {
      // 错误 toast 已由 client 层统一呈现；弹窗停留可重试
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="菜单权限"
      open
      onOk={() => void handleOk()}
      onCancel={onClose}
      confirmLoading={submitting}
      okButtonProps={{ disabled: !ready }}
      width={520}
    >
      <Form labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
        <Form.Item label="角色名称">
          <Input value={target.name} disabled />
        </Form.Item>
        <Form.Item label="角色标识">
          <Input value={target.code} disabled />
        </Form.Item>
        <Form.Item label="菜单权限">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Checkbox
              checked={
                checkedKeys.length > 0 && checkedKeys.length === allKeys.length
              }
              indeterminate={
                checkedKeys.length > 0 && checkedKeys.length < allKeys.length
              }
              onChange={(e) => {
                // 全选/全不选（联动模式勾父即全勾子——全集即全选）
                setUserChecked(e.target.checked ? allKeys : []);
              }}
            >
              全选/全不选
            </Checkbox>
            <div
              style={{
                border: `1px solid ${token.colorBorder}`,
                padding: 8,
                borderRadius: 6,
              }}
            >
              {/* height=360 启用虚拟滚动——菜单 simple-list 全量 3490 节点
                  （antd Tree 无 height 不虚拟滚动全量渲染必卡）；受控
                  expandedKeys 保证异步数据到达后默认全展开（见上注释） */}
              <Tree
                checkable
                checkStrictly={false}
                checkedKeys={checkedKeys}
                onCheck={(keys) => {
                  setUserChecked(keys as Key[]);
                }}
                expandedKeys={expandedKeys}
                onExpand={(keys) => {
                  setUserExpanded(keys);
                }}
                treeData={tree}
                height={360}
              />
            </div>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function MenuAssignForm({
  target,
  onClose,
  onSuccess,
}: {
  /** 分配目标行数据（undefined = 关闭） */
  target: RoleRespVO | undefined;
  onClose: () => void;
  onSuccess: () => void;
}) {
  // 条件渲染：target 存在才挂载 Inner（卸载即重置）
  return target === undefined ? null : (
    <MenuAssignFormInner
      target={target}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
