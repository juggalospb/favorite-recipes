import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BottomSheet,
  PageLayout,
  PrimaryButton,
  SecondaryButton,
  TopBar,
  Toast,
} from "../components/common";
import {
  AboutCard,
  ImportConfirmDialogContent,
  SettingsActionCard,
  VersionHistory,
} from "../components/recipe-ui";
import {
  ABOUT_TEXT,
  APP_NAME,
  APP_VERSION,
  VERSION_HISTORY,
} from "../constants/app";
import { ROUTES } from "../constants/config";
import { importAllData } from "../db/storage";
import type { ExportPayload } from "../types/types";
import {
  createBackupFileName,
  downloadJsonFile,
  exportedPhotosToBlobs,
  exportRecipesToJson,
  importRecipesFromJson,
} from "../utils/utils";

export default function SettingsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const [pendingImportPayload, setPendingImportPayload] = useState<ExportPayload | null>(null);

  function showMessage(message: string) {
    setToastMessage(message);
    setShowToast(true);

    window.setTimeout(() => {
      setShowToast(false);
    }, 2200);
  }

  async function handleExport() {
    try {
      const json = await exportRecipesToJson();
      downloadJsonFile(createBackupFileName(), json);
      showMessage("Резервная копия сохранена");
    } catch (error) {
      console.error(error);
      showMessage("Не удалось экспортировать рецепты");
    }
  }

  async function handleImportFile(file: File) {
    try {
      const result = await importRecipesFromJson(file);

      if (!result.valid || !result.payload) {
        showMessage(result.error || "Не удалось импортировать файл");
        return;
      }

      setPendingImportPayload(result.payload);
      setImportSheetOpen(true);
    } catch (error) {
      console.error(error);
      showMessage("Файл не удалось прочитать");
    }
  }

  async function confirmImport() {
    if (!pendingImportPayload) {
      return;
    }

    try {
      const photos = await exportedPhotosToBlobs(pendingImportPayload);
      await importAllData(pendingImportPayload, photos);

      setImportSheetOpen(false);
      setPendingImportPayload(null);
      showMessage("Рецепты импортированы");
      navigate(ROUTES.home);
    } catch (error) {
      console.error(error);
      showMessage("Не удалось завершить импорт");
    }
  }

  return (
    <PageLayout>
      <div className="page-stack">
        <TopBar
          title="Настройки"
          leftSlot={<BackButton onClick={() => navigate(ROUTES.home)} />}
        />

        <div className="settings-stack">
          <AboutCard title={APP_NAME} text={ABOUT_TEXT} />

          <SettingsActionCard
            title="Экспорт рецептов"
            description="Сохранить резервную копию всех рецептов и фотографий в JSON"
            action={<PrimaryButton onClick={handleExport}>Экспортировать рецепты</PrimaryButton>}
          />

          <SettingsActionCard
            title="Импорт рецептов"
            description="Восстановить рецепты из ранее сохраненного JSON-файла"
            action={
              <SecondaryButton onClick={() => fileInputRef.current?.click()}>
                Импортировать рецепты
              </SecondaryButton>
            }
          />

          <VersionHistory versions={VERSION_HISTORY} />
        </div>
      </div>

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="application/json"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            handleImportFile(file);
          }
          event.currentTarget.value = "";
        }}
      />

      <BottomSheet
        open={importSheetOpen}
        title="Подтверждение импорта"
        onClose={() => setImportSheetOpen(false)}
      >
        <ImportConfirmDialogContent
          onConfirm={confirmImport}
          onCancel={() => setImportSheetOpen(false)}
        />
      </BottomSheet>

      <Toast open={showToast} message={toastMessage} />
    </PageLayout>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="icon-button"
      onClick={onClick}
      aria-label="Назад"
      title="Назад"
    >
      <span className="icon-button__icon">←</span>
    </button>
  );
}