import React, { useState } from "react";
import { Input, Button, Alert } from "antd";
import { LockOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { login } from "../../lib/api";
import { useUserStore } from "../../store/userStore";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setUser = useUserStore((s) => s.setUser);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await login({
        email,
        password,
        display_name: displayName || undefined,
      });
      setUser(
        {
          id: res.user_id,
          email: res.email,
          display_name: res.display_name,
        },
        res.token,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 w-full"
      id="login-form"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="login-email" className="text-sm font-semibold text-zinc-950">
          Email
        </label>
        <Input
          id="login-email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          size="large"
          prefix={<MailOutlined className="text-zinc-400" />}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="login-password" className="text-sm font-semibold text-zinc-950">
          Password
        </label>
        <Input.Password
          id="login-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          size="large"
          prefix={<LockOutlined className="text-zinc-400" />}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="login-displayname" className="text-sm font-semibold text-zinc-950">
          Display Name <span className="text-zinc-400 font-normal">(optional — auto-generated on first login)</span>
        </label>
        <Input
          id="login-displayname"
          type="text"
          placeholder="CreativeBattler"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          size="large"
          prefix={<UserOutlined className="text-zinc-400" />}
        />
      </div>
      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          closable
          onClose={() => setError("")}
        />
      )}
      <Button
        type="primary"
        htmlType="submit"
        loading={loading}
        size="large"
        block
        id="login-submit"
        className="mt-1"
      >
        Sign In / Create Account
      </Button>
    </form>
  );
}
