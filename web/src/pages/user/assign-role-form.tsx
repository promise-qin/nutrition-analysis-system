import { useEffect, useState } from 'react';
import { App, Form, Input, Modal, Select } from 'antd';
import { request } from '../../api/client';
import type { RoleRespVO, UserRespVO } from '../../api';

// 001 T7：分配角色弹窗（plan D8——官方 UserAssignRoleForm 同形态）——
// 打开时回显 list-user-roles(userId) + 拉取 role/simple-list 多选；
// 提交 assign-user-role 单请求（原子——无"用户已建但无角色"中间态）。
// 官方同款顶部展示 username/nickname（disabled），让用户确认操作对象。
// 数据加载在独立子组件 AssignRoleFormInner：destroyOnHidden 卸载即清理，
// 规避 react-hooks/set-state-in-effect（T5 登录页同型坑——effect 内同步 setState 拦截）。
// T8 P3-1 修正（PR #79 复审）：role/simple-list 契约返回实为 RoleRespVO
// （非 RoleSimpleRespVO）——类型引用更正，字段 id/name 两型同构无行为差异。

function AssignRoleFormInner({
  target,
  onSuccess,
  onClose,
}: {
  target: UserRespVO;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [roleIds, setRoleIds] = useState<number[]>([]);
  const [roleList, setRoleList] = useState<RoleRespVO[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // 挂载即加载：回显已有角色 + 角色列表（官方 open() 同款两请求）；
  // async 回调内 setState（非 effect 体内同步调用）——挂载即发的标准数据获取
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [currentRoleIds, list] = await Promise.all([
          request<number[]>('/system/permission/list-user-roles', {
            params: { userId: target.id },
          }),
          request<RoleRespVO[]>('/system/role/simple-list'),
        ]);
        if (!cancelled) {
          setRoleIds([...currentRoleIds]);
          setRoleList(list);
        }
      } catch {
        // 错误 toast 已由 client 层统一呈现
      } finally {
        if (!cancelled) {
          setRolesLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [target.id]);

  const handleOk = async () => {
    setSubmitting(true);
    try {
      await request('/system/permission/assign-user-role', {
        method: 'POST',
        body: { userId: target.id, roleIds },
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
      title="分配角色"
      open
      onOk={() => void handleOk()}
      onCancel={onClose}
      confirmLoading={submitting}
      destroyOnHidden
    >
      <Form labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
        <Form.Item label="用户账号">
          <Input value={target.username} disabled />
        </Form.Item>
        <Form.Item label="用户昵称">
          <Input value={target.nickname} disabled />
        </Form.Item>
        <Form.Item label="角色">
          <Select
            mode="multiple"
            value={roleIds}
            onChange={setRoleIds}
            loading={rolesLoading}
            placeholder="请选择角色"
            options={roleList.map((role) => ({
              value: role.id,
              label: role.name,
            }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function AssignRoleForm({
  target,
  onClose,
  onSuccess,
}: {
  /** 分配目标行数据（undefined = 关闭） */
  target: UserRespVO | undefined;
  onClose: () => void;
  onSuccess: () => void;
}) {
  // 条件渲染：target 存在才挂载 Inner（destroyOnHidden + 卸载即重置的等价物）
  return target === undefined ? null : (
    <AssignRoleFormInner
      target={target}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
