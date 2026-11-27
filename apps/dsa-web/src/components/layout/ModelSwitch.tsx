// Fork patch_model_switch (2026-11-27): AI model switch in the sidebar — NVIDIA Nemotron ⇄ DeepSeek V4 Flash,
// both via OpenRouter. Saves LITELLM_MODEL through the Settings API and makes the other model the fallback.
import type React from 'react';
import { useEffect, useState } from 'react';
import { systemConfigApi } from '../../api/systemConfig';

const MODELS = [
  { value: 'openai/nvidia/nemotron-3.5-super-vl', label: 'Nemotron · NVIDIA', price: '$0.15 / $0.47 per 1M' },
  { value: 'openai/deepseek/deepseek-v4-flash', label: 'DeepSeek V4 Flash', price: '$0.09 / $0.18 per 1M' },
  { value: 'openai/qwen/qwen3.7-flash', label: 'Qwen 3.7 Flash', price: '$0.03 / $0.13 per 1M' },
];

export const ModelSwitch: React.FC<{ collapsed?: boolean }> = ({ collapsed = false }) => {
  const [current, setCurrent] = useState<string>('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    systemConfigApi.getConfig(false)
      .then((cfg) => setCurrent(cfg.items.find((i) => i.key === 'LITELLM_MODEL')?.value ?? ''))
      .catch(() => setState('error'));
  }, []);

  const known = MODELS.some((m) => m.value === current);

  const onChange = async (value: string) => {
    // 27.11.: backup chain = the other models in list order (Nemotron -> DeepSeek V4 Flash -> Qwen 3.7 Flash)
    const other = MODELS.filter((m) => m.value !== value).map((m) => m.value).join(',');
    setState('saving');
    try {
      const cfg = await systemConfigApi.getConfig(false);
      await systemConfigApi.update({
        configVersion: cfg.configVersion,
        maskToken: cfg.maskToken,
        reloadNow: true,
        items: [
          { key: 'LITELLM_MODEL', value },
          { key: 'LITELLM_FALLBACK_MODELS', value: other },
        ],
      });
      setCurrent(value);
      setState('saved');
      window.setTimeout(() => setState('idle'), 1500);
    } catch {
      setState('error');
    }
  };

  return (
    <label
      className="flex w-full flex-col gap-1 rounded-xl border border-border/70 bg-card/70 px-2 py-1.5 text-[11px] text-secondary-text"
      title="AI model for every analysis in this app (also the daily reports). The other one is the automatic backup. Both via OpenRouter."
    >
      {!collapsed && (
        <span className="flex items-center justify-between font-semibold uppercase tracking-wide">
          <span>🤖 AI model</span>
          {state === 'saving' && <span className="normal-case">saving…</span>}
          {state === 'saved' && <span className="normal-case text-success">✓ saved</span>}
          {state === 'error' && <span className="normal-case text-danger">error</span>}
        </span>
      )}
      <select
        value={known ? current : ''}
        disabled={state === 'saving'}
        onChange={(e) => void onChange(e.target.value)}
        className="w-full cursor-pointer rounded-lg border border-border/60 bg-background px-1.5 py-1 text-xs font-medium text-foreground outline-none"
        aria-label="AI model"
      >
        {!known && <option value="">{current ? `${current} (custom)` : 'Loading…'}</option>}
        {MODELS.map((m) => (
          <option key={m.value} value={m.value}>{collapsed ? (m.label.startsWith('Nemotron') ? 'NV' : m.label.startsWith('Qwen') ? 'QW' : 'DS') : `${m.label} · ${m.price}`}</option>
        ))}
      </select>
    </label>
  );
};
