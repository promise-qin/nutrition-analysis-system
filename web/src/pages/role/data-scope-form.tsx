import { useMemo, useState } from 'react';
import { App, Form, Input, Modal, Select, Tree, theme } from 'antd';
import type { Key } from 'react';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { DeptSimpleRespVO, RoleRespVO } from '../../api';
import { buildSimpleTree, collectTreeKeys } from './tree-utils';

// 001 T8：数据权限分配弹窗（官方 RoleDataPermissionForm.vue 参照——
// 用户拍板纳入，超 tasks.md 范围将登记收敛检查偏差）。
// 勾选口径与官方默认相反（重读官方源码核正：其 checkStrictly ref 默认
// true 但模板绑定 :check-strictly="!checkStrictly"=false——官方默认联动
// 附开关可切严格）：本实现固定 checkStrictly 严格模式（父子不联动），
// 勾选即所选、提交不含半选父、回显直接喂全集（无联动陷阱）——语义
// 单义更不易错；dataScope≠2（指定部门）时 dataScopeDeptIds 提交空数组
// （官方同款）。与官方默认的差异属有意决策，走查时如实登记。
// 回显：RoleRespVO 行数据含 dataScope/dataScopeDeptIds（page 全量字段，
// 无需 get 请求）——派生态模式（userChecked ?? 回显集），规避
// react-hooks/set-state-in-effect（T5/T7 已知 lint 拦截项）。

/** DataScopeEnum（后端枚举实锚：1 全部/2 指定部门/3 本部门/4 本部门及以下/5 仅本人） */
const DATA_SCOPE_OPTIONS = [
  { value: 1, label: '全部数据权限' },
  { value: 2, label: '指定部门数据权限' },
  { value: 3, label: '本部门数据权限' },
  { value: 4, label: '本部门及以下数据权限' },
  { value: 5, label: '仅本人数据权限' },
];

const DEPT_CUSTOM = 2;

function DataScopeFormInner({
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
  const [dataScope, setDataScope] = useState<number | undefined>(
    target.dataScope ?? undefined,
  );
  // 用户勾选态（undefined = 未触碰，用回显派生）；严格模式勾选即所选
  const [userChecked, setUserChecked] = useState<Key[] | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  // 部门树：SWR 承载非分页数据；弹窗打开就拉（切换到指定部门时树已就绪）
  const { data: deptList } = useSwr<DeptSimpleRespVO[]>(
    target === undefined ? null : '/system/dept/simple-list',
  );
  const { tree } = useMemo(() => buildSimpleTree(deptList ?? []), [deptList]);

  // 受控展开：数据到达时展开全部（defaultExpandAll 仅首渲染计算——SWR
  // 异步数据下失效，rc-tree 实现语义，同 menu-assign-form 复审 P2-1 修正）
  const allKeys = useMemo(() => collectTreeKeys(tree), [tree]);
  const [userExpanded, setUserExpanded] = useState<Key[] | undefined>(
    undefined,
  );
  const expandedKeys: Key[] = userExpanded ?? allKeys;

  // 回显勾选：行数据 dataScopeDeptIds（number[] → 树 key string）
  const initialChecked = useMemo(
    () => (target.dataScopeDeptIds ?? []).map(String),
    [target],
  );
  const checkedKeys: Key[] = userChecked ?? initialChecked;

  const handleOk = async () => {
    if (dataScope === undefined) {
      return; // Select 必选（回显兜底：行数据 dataScope 为空则用户必选）
    }
    setSubmitting(true);
    try {
      await request('/system/permission/assign-role-data-scope', {
        method: 'POST',
        body: {
          roleId: target.id,
          dataScope,
          // 严格模式勾选即所选；非指定部门提交空数组（官方同款）
          dataScopeDeptIds:
            dataScope === DEPT_CUSTOM ? checkedKeys.map(Number) : [],
        },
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
      title="数据权限"
      open
      onOk={() => void handleOk()}
      onCancel={onClose}
      confirmLoading={submitting}
      width={520}
    >
      <Form labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
        <Form.Item label="角色名称">
          <Input value={target.name} disabled />
        </Form.Item>
        <Form.Item label="角色标识">
          <Input value={target.code} disabled />
        </Form.Item>
        <Form.Item label="权限范围">
          <Select
            value={dataScope}
            onChange={setDataScope}
            placeholder="请选择权限范围"
            options={DATA_SCOPE_OPTIONS}
            style={{ width: '100%' }}
          />
        </Form.Item>
        {dataScope === DEPT_CUSTOM ? (
          <Form.Item label="指定部门">
            <div
              style={{
                border: `1px solid ${token.colorBorder}`,
                padding: 8,
                borderRadius: 6,
              }}
            >
              {/* checkStrictly：严格模式父子不联动（与官方默认联动模式的
                  有意差异，见文件头注释）；回显集直接喂（严格模式无陷阱）；
                  height 启用虚拟滚动 + 受控 expandedKeys（同上） */}
              <Tree
                checkable
                checkStrictly
                checkedKeys={checkedKeys}
                onCheck={(keys) => {
                  // 严格模式参数为 {checked, halfChecked} 对象形态
                  const checked = Array.isArray(keys) ? keys : keys.checked;
                  setUserChecked(checked);
                }}
                expandedKeys={expandedKeys}
                onExpand={(keys) => {
                  setUserExpanded(keys);
                }}
                treeData={tree}
                height={320}
              />
            </div>
          </Form.Item>
        ) : null}
      </Form>
    </Modal>
  );
}

export function DataScopeForm({
  target,
  onClose,
  onSuccess,
}: {
  /** 分配目标行数据（undefined = 关闭） */
  target: RoleRespVO | undefined;
  onClose: () => void;
  onSuccess: () => void;
}) {
  return target === undefined ? null : (
    <DataScopeFormInner
      target={target}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
