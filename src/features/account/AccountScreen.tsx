import { useRef, useState } from "react";
import {
  Bell,
  Check,
  Download,
  PauseCircle,
  PlayCircle,
  Sliders,
  Upload,
  User,
} from "lucide-react";
import { useApp } from "../../app/AppContext";
import {
  requestNotificationPermission,
  //sendTestNotification,
} from "../../core/notifications/notification-service";
import {
  ATTRIBUTE_META,
  ATTRIBUTE_ORDER,
  WINDOW_STATE_LABELS,
} from "../../shared/constants/attributes";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog";
import { HelpButton } from "../../shared/components/HelpButton";
import type { AttributeKey } from "../../shared/types/domain";

const AVATAR_COLORS = [
  "#A78BFA",
  "#F472B6",
  "#2DD4BF",
  "#FB923C",
  "#38BDF8",
  "#E879F9",
];
const WEEK_DAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

export function AccountScreen() {
  const {
    profile,
    configs,
    windows,
    settings,
    updateProfile,
    updateAttributeConfig,
    updateSettings,
    togglePauseAttribute,
    exportBackup,
    restoreBackup,
  } = useApp();

  const [nameInput, setNameInput] = useState(profile?.name ?? "Jason");
  const [avatarColor, setAvatarColor] = useState(
    profile?.avatarColor ?? "#A78BFA",
  );
  const [profileSaved, setProfileSaved] = useState(false);

  const [editingAttr, setEditingAttr] = useState<AttributeKey | null>(null);
  const [draftWindowHours, setDraftWindowHours] = useState<string>("");
  const [draftRecoveryHours, setDraftRecoveryHours] = useState<string>("");
  const [savedAttrFeedback, setSavedAttrFeedback] =
    useState<AttributeKey | null>(null);
  const [attrError, setAttrError] = useState<string | null>(null);
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(
    null,
  );
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  // const [notifFeedback, setNotifFeedback] = useState<{
  //   ok: boolean;
  //   message: string;
  // } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) return;
    await updateProfile({ name: nameInput.trim(), avatarColor });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleToggleGlobalNotif = async () => {
    if (!settings) return;
    const nextEnabled = !settings.notifications.enabled;
    if (nextEnabled) {
      await requestNotificationPermission();
    }
    await updateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        enabled: nextEnabled,
      },
    });
  };

  const handleToggleCategoryNotif = async (key: AttributeKey) => {
    if (!settings) return;
    await updateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        categories: {
          ...settings.notifications.categories,
          [key]: !settings.notifications.categories[key],
        },
      },
    });
  };

  const handleExport = async () => {
    setBackupError(null);
    setBackupMessage(null);
    try {
      const target = await exportBackup();
      setBackupMessage(`Backup exportado com sucesso (${target}).`);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Erro ao exportar backup.",
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    setBackupMessage(null);
    const text = await file.text();
    setPendingRestoreJson(text);
    e.target.value = "";
  };

  const initial = (nameInput.trim()[0] ?? "J").toUpperCase();

  return (
    <div className="space-y-6 pb-8 pt-2">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Conta
          </h1>
          <p className="text-xs text-zinc-400">
            Perfil, janelas, notificações e backup local
          </p>
        </div>
        <HelpButton pageKey="account" />
      </header>

      {/* Perfil */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <User size={16} className="text-purple-400" />
          Perfil do Usuário
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold text-[#0A0A0D]"
            style={{ backgroundColor: avatarColor }}
          >
            {initial}
          </div>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Seu nome"
            aria-label="Nome do usuário"
            className="flex-1 rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAvatarColor(c)}
                aria-label={`Cor ${c}`}
                className={`h-7 w-7 rounded-full border-2 ${
                  avatarColor === c
                    ? "border-white scale-110"
                    : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={handleSaveProfile}
            className="inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0A0A0D]"
          >
            {profileSaved ? <Check size={14} /> : null}
            {profileSaved ? "Salvo" : "Salvar Perfil"}
          </button>
        </div>
      </section>

      {/* Configurações das Janelas e Pausa */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sliders size={16} className="text-pink-400" />
          Atributos e Janelas de Atividade
        </div>

        <div className="space-y-2.5">
          {ATTRIBUTE_ORDER.map((key) => {
            const cfg = configs[key];
            const win = windows[key];
            const meta = ATTRIBUTE_META[key];
            if (!cfg || !win) return null;
            const isPaused = win.state === "PAUSED";
            const isOpen = editingAttr === key;

            return (
              <div
                key={key}
                className="rounded-xl border border-[#262630] bg-[#1B1B22] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isOpen) {
                        setEditingAttr(null);
                      } else {
                        setEditingAttr(key);
                        setDraftWindowHours(String(cfg.windowDurationHours));
                        setDraftRecoveryHours(
                          String(cfg.recoveryDurationHours),
                        );
                        setAttrError(null);
                      }
                    }}
                    className="flex-1 text-left"
                  >
                    <p
                      className="text-sm font-semibold"
                      style={{ color: meta.color }}
                    >
                      {meta.label}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Janela: {cfg.windowDurationHours}h • Recuperação:{" "}
                      {cfg.recoveryDurationHours}h • Estado:{" "}
                      {WINDOW_STATE_LABELS[win.state]}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePauseAttribute(key, "Pausa manual")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      isPaused
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-[#252530] text-zinc-300"
                    }`}
                  >
                    {isPaused ? (
                      <PlayCircle size={14} />
                    ) : (
                      <PauseCircle size={14} />
                    )}
                    {isPaused ? "Retomar" : "Pausar"}
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-3 space-y-3 border-t border-[#2A2A35] pt-3 text-xs">
                    {attrError && (
                      <p className="rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] text-rose-300">
                        {attrError}
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-zinc-400">
                          Janela (mín. 1h)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={168}
                          value={draftWindowHours}
                          onChange={(e) => setDraftWindowHours(e.target.value)}
                          aria-label={`Duração da janela de ${meta.label} em horas`}
                          className="mt-1 w-full rounded-lg border border-[#2E2E3A] bg-[#131318] px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-400">
                          Recuperação (horas)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={72}
                          value={draftRecoveryHours}
                          onChange={(e) =>
                            setDraftRecoveryHours(e.target.value)
                          }
                          aria-label={`Duração da recuperação de ${meta.label} em horas`}
                          className="mt-1 w-full rounded-lg border border-[#2E2E3A] bg-[#131318] px-2.5 py-1.5 text-white"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        const winH = Number(draftWindowHours);
                        const recH = Number(draftRecoveryHours);
                        if (!Number.isFinite(winH) || winH < 1 || winH > 168) {
                          setAttrError(
                            "A janela deve ter entre 1 e 168 horas.",
                          );
                          return;
                        }
                        if (!Number.isFinite(recH) || recH < 0 || recH > 72) {
                          setAttrError(
                            "A recuperação deve ter entre 0 e 72 horas.",
                          );
                          return;
                        }
                        setAttrError(null);
                        await updateAttributeConfig({
                          ...cfg,
                          windowDurationHours: Math.round(winH),
                          recoveryDurationHours: Math.round(recH),
                        });
                        setSavedAttrFeedback(key);
                        setTimeout(() => setSavedAttrFeedback(null), 2000);
                      }}
                      className="w-full rounded-lg py-2 text-xs font-bold text-[#0A0A0D]"
                      style={{ backgroundColor: meta.color }}
                    >
                      {savedAttrFeedback === key ? "Salvo!" : "Salvar horários"}
                    </button>

                    <div>
                      <label className="text-zinc-400">
                        Dias de descanso programado (sem penalidade)
                      </label>
                      <div className="mt-1.5 flex gap-1.5">
                        {WEEK_DAYS.map((label, dayIdx) => {
                          const active = cfg.restDays.includes(dayIdx);
                          return (
                            <button
                              key={dayIdx}
                              type="button"
                              onClick={() => {
                                const nextDays = active
                                  ? cfg.restDays.filter((d) => d !== dayIdx)
                                  : [...cfg.restDays, dayIdx];
                                updateAttributeConfig({
                                  ...cfg,
                                  restDays: nextDays,
                                });
                              }}
                              className={`h-8 flex-1 rounded-lg font-semibold ${
                                active
                                  ? "bg-teal-400 text-[#0A0A0D]"
                                  : "border border-[#2E2E3A] bg-[#131318] text-zinc-400"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Notificações */}
      {settings && (
        <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bell size={16} className="text-teal-400" />
              Notificações Locais
            </div>
            <button
              type="button"
              onClick={handleToggleGlobalNotif}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                settings.notifications.enabled
                  ? "bg-teal-400 text-[#0A0A0D]"
                  : "bg-[#252530] text-zinc-400"
              }`}
            >
              {settings.notifications.enabled ? "Ativadas" : "Desativadas"}
            </button>
          </div>

          {settings.notifications.enabled && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-2">
                {ATTRIBUTE_ORDER.map((key) => {
                  const enabled = settings.notifications.categories[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleCategoryNotif(key)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                        enabled
                          ? "border-teal-500/30 bg-teal-500/10 text-zinc-100"
                          : "border-[#262630] bg-[#1B1B22] text-zinc-500"
                      }`}
                    >
                      <span>{ATTRIBUTE_META[key].shortLabel}</span>
                      <span>{enabled ? "Sim" : "Não"}</span>
                    </button>
                  );
                })}
              </div>

              {/* <button
                type="button"
                onClick={async () => {
                  const res = await sendTestNotification();
                  setNotifFeedback(res);
                  setTimeout(() => setNotifFeedback(null), 4000);
                }}
                className="w-full rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-2.5 text-xs font-semibold text-zinc-200 active:bg-[#24242E]"
              >
                Enviar notificação de teste
              </button> */}

              {/* {notifFeedback && (
                <p
                  className={`rounded-xl px-3 py-2 text-xs ${
                    notifFeedback.ok
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {notifFeedback.message}
                </p>
              )} */}
            </div>
          )}
        </section>
      )}

      {/* Backup e Restauração */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Backup e Restauração (JSON)
        </h2>
        <p className="text-xs text-zinc-400">
          Seus dados ficam salvos localmente em SQLite. Exporte um arquivo JSON
          para guardar seu histórico e progresso com segurança.
        </p>

        {backupMessage && (
          <p className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
            {backupMessage}
          </p>
        )}
        {backupError && (
          <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
            {backupError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-xs font-semibold text-white active:bg-[#24242E]"
          >
            <Download size={15} />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-xs font-semibold text-white active:bg-[#24242E]"
          >
            <Upload size={15} />
            Restaurar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingRestoreJson)}
        title="Restaurar backup?"
        description="Esta ação substituirá todos os dados atuais (perfil, atividades, histórico, janelas e pontos) pelos dados do arquivo selecionado."
        confirmLabel="Substituir e Restaurar"
        onCancel={() => setPendingRestoreJson(null)}
        onConfirm={async () => {
          if (!pendingRestoreJson) return;
          try {
            await restoreBackup(pendingRestoreJson);
            setBackupMessage("Backup restaurado com sucesso!");
            setBackupError(null);
          } catch (err) {
            setBackupError(
              err instanceof Error ? err.message : "Falha ao restaurar backup.",
            );
          } finally {
            setPendingRestoreJson(null);
          }
        }}
      />
    </div>
  );
}
