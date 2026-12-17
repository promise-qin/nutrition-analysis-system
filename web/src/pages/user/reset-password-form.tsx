import { useState } from 'react';
import { ModalForm, ProFormText } from '@ant-design/pro-components';
import { request } from '../../api/client';
import type { UserRespVO } from '../../api';

// 001 T7：重置密码弹窗（plan D8）——单密码字段 4-16（对齐后端 UserUpdatePasswordReqVO
//  @Length(min=4,max=16)）；官方 ElMessageBox.prompt 单输入等价物，ModalForm 化
//  以获得统一校验/提交按钮 loading 形态。走查 ⑥ 的新密码即由此弹窗设置。

export function ResetPasswordForm({
  target,
  onClose,
  onSuccess,
}: {
  /** 重置目标行数据（undefined = 关闭） */
  target: UserRespVO | undefined;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async (values: { password: string }) => {
    setSubmitting(true);
    try {
      await request('/system/user/update-password', {
        method: 'PUT',
        body: { id: target?.id, password: values.password },
      });
      onSuccess();
      return true;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalForm<{ password: string }>
      title={`重置密码（${target?.username ?? ''}）`}
      open={target !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      modalProps={{ destroyOnHidden: true, confirmLoading: submitting }}
      onFinish={handleFinish}
      width={420}
    >
      <ProFormText.Password
        name="password"
        label="新密码"
        placeholder="请输入新密码"
        rules={[
          { required: true, message: '新密码不能为空' },
          { min: 4, max: 16, message: '密码长度为 4-16 位' },
        ]}
      />
    </ModalForm>
  );
}
