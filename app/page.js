"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./VehicleInput.module.css";

const PRESETS = {
  uss: { label: "USS系（左下）", x: 0.04, y: 0.7, w: 0.45, h: 0.28 },
  taa: { label: "TAA系（左下広め）", x: 0.03, y: 0.68, w: 0.46, h: 0.3 },
  ju: { label: "JU系（下部左）", x: 0.05, y: 0.72, w: 0.44, h: 0.26 },
};

const FALLBACK_AXELA = {
  vin: "BL5FP-104796",
  modelName: "アクセラ 15C",
  firstRegistration: "平成22年7月（\"22 7月）",
  mileage: "29,262 KM",
  inspectionDate: "",
  notes: "出品番号 30488 / 評価点 4.5 / 室内薄汚れ・バンパー下A・外装小傷有り",
};

function formatInspection(dateStr) {
  if (!dateStr || !String(dateStr).trim()) {
    return "なし／記載なし";
  }
  return `あり（${String(dateStr).trim()}）`;
}

export default function VehicleInputPage() {
  const [vin, setVin] = useState("");
  const [modelName, setModelName] = useState("");
  const [notes, setNotes] = useState("");
  const [firstRegistration, setFirstRegistration] = useState("");
  const [mileage, setMileage] = useState("");
  const [inspectionDate, setInspectionDate] = useState("");

  const [auctionImageUrl, setAuctionImageUrl] = useState("");
  const [frontCropUrl, setFrontCropUrl] = useState("");
  const [presetKey, setPresetKey] = useState("uss");
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0, scale: 1 });
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [savedList, setSavedList] = useState([]);

  const fileInputRef = useRef(null);

  const activeCropRect = useMemo(() => {
    const base = PRESETS[presetKey] || PRESETS.uss;
    const w = Math.min(0.9, Math.max(0.15, base.w * cropOffset.scale));
    const h = Math.min(0.9, Math.max(0.15, base.h * cropOffset.scale));
    const x = Math.min(1 - w, Math.max(0, base.x + cropOffset.x));
    const y = Math.min(1 - h, Math.max(0, base.y + cropOffset.y));
    return { x, y, w, h };
  }, [presetKey, cropOffset]);

  const cropFrontImage = async (dataUrl, rect) => {
    if (!dataUrl) {
      setFrontCropUrl("");
      return;
    }
    const img = new Image();
    img.src = dataUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const sx = Math.round(img.width * rect.x);
    const sy = Math.round(img.height * rect.y);
    const sw = Math.max(1, Math.round(img.width * rect.w));
    const sh = Math.max(1, Math.round(img.height * rect.h));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    setFrontCropUrl(canvas.toDataURL("image/jpeg", 0.92));
  };

  useEffect(() => {
    if (!auctionImageUrl) return;
    cropFrontImage(auctionImageUrl, activeCropRect).catch(() => {
      setFrontCropUrl("");
    });
  }, [auctionImageUrl, activeCropRect]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const loadImageFile = (file) => {
    if (!file || !file.type.startsWith("image/")) {
      setStatusMessage("画像ファイルを選択してください。");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      setAuctionImageUrl(url);
      setStatusMessage("画像を読み込みました。OCR抽出または切り出し微調整ができます。");
    };
    reader.readAsDataURL(file);
  };

  const applyExtractedData = (data) => {
    setFirstRegistration(data.firstRegistration || "");
    setVin(data.vin || "");
    setMileage(data.mileage || "");
    setInspectionDate(data.inspectionDate || "");
    if (data.modelName) setModelName(data.modelName);
    if (data.notes) setNotes(data.notes);
  };

  const handleRunOcr = async () => {
    setOcrLoading(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: auctionImageUrl || null,
          preset: presetKey,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      applyExtractedData(data);
      setStatusMessage("OCR（モック）から抜粋データを反映しました。");
    } catch {
      applyExtractedData(FALLBACK_AXELA);
      setStatusMessage(
        "OCR通信に失敗したため、アクセラ 15C のフォールバックデータを反映しました。"
      );
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setStatusMessage("");

    const payload = {
      vin: vin.trim(),
      modelName: modelName.trim(),
      firstRegistration: firstRegistration.trim(),
      mileage: mileage.trim(),
      inspectionDate: inspectionDate.trim(),
      notes: notes.trim(),
      frontCropUrl,
      preset: presetKey,
    };

    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      const record = result.data || { ...payload, id: Date.now() };
      setSavedList((prev) => [record, ...prev]);
      setStatusMessage("車両データを保存（モック）しました。");
    } catch {
      setSavedList((prev) => [{ ...payload, id: Date.now() }, ...prev]);
      setStatusMessage("通信エラーのためローカル一覧に一時保存しました。");
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>車両情報登録システム</h1>
        <p className={styles.subtitle}>
          オークション用紙から抜粋・フロント切り出し・拡大確認
        </p>
      </header>

      <form className={styles.card} onSubmit={handleSave}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="vin">
            車両識別番号（VIN / 車体番号）
          </label>
          <input
            id="vin"
            className={styles.input}
            value={vin}
            onChange={(e) => setVin(e.target.value)}
            placeholder="例: BL5FP-104796"
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="modelName">
            モデル名
          </label>
          <input
            id="modelName"
            className={styles.input}
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            placeholder="例: アクセラ 15C"
          />
        </div>

        <div
          className={`${styles.dropzone} ${isDraggingFile ? styles.dropzoneActive : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            loadImageFile(e.dataTransfer.files?.[0]);
          }}
        >
          <p className={styles.dropTitle}>オークション用紙画像アップロード</p>
          <div className={styles.dropActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => fileInputRef.current?.click()}
            >
              ファイルを選択
            </button>
            <button
              type="button"
              className={styles.ghostBtn}
              onClick={() => {
                applyExtractedData(FALLBACK_AXELA);
                setStatusMessage("アクセラ 15C のサンプル値を入力しました。");
              }}
            >
              アクセラ15C見本を反映
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className={styles.hiddenInput}
            onChange={(e) => loadImageFile(e.target.files?.[0])}
          />
          <p className={styles.dropHint}>
            カメラロールから選ぶか、ここにドラッグ＆ドロップしてください。
          </p>
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="notes">
            特記事項・軽微な損傷メモ（手動入力）
          </label>
          <textarea
            id="notes"
            className={styles.textarea}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="例: フロントバンパー小規模の擦り傷あり。"
          />
        </div>

        <div className={styles.buttonRow}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleRunOcr}
            disabled={ocrLoading}
          >
            {ocrLoading ? "抽出中..." : "データ抽出を試行 (OCR)"}
          </button>
          <button
            type="submit"
            className={styles.primaryBtn}
            disabled={saveLoading}
          >
            {saveLoading ? "保存中..." : "全データを保存する"}
          </button>
        </div>

        {statusMessage && <p className={styles.status}>{statusMessage}</p>}
      </form>

      {(auctionImageUrl || vin || firstRegistration || mileage) && (
        <section className={styles.card} aria-label="オークション抜粋データ">
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>抜粋データ・フロント画像</h2>
            {auctionImageUrl && (
              <button
                type="button"
                className={styles.expandBtn}
                onClick={() => {
                  setZoom(1);
                  setIsModalOpen(true);
                }}
              >
                オークション画像を展開
              </button>
            )}
          </div>

          <div className={styles.extractGrid}>
            <div className={styles.frontWrap}>
              {frontCropUrl ? (
                <img
                  src={frontCropUrl}
                  alt="車両フロント切り出し画像"
                  className={styles.frontImg}
                />
              ) : (
                <div className={styles.frontEmpty}>
                  画像を選ぶとフロント部分が切り出されます
                </div>
              )}
            </div>

            <dl className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <dt>初年度登録</dt>
                <dd>{firstRegistration || "—"}</dd>
              </div>
              <div className={styles.metaItem}>
                <dt>車体番号</dt>
                <dd>{vin || "—"}</dd>
              </div>
              <div className={styles.metaItem}>
                <dt>走行距離</dt>
                <dd>{mileage || "—"}</dd>
              </div>
              <div className={styles.metaItem}>
                <dt>車検満了日（有無）</dt>
                <dd>{formatInspection(inspectionDate)}</dd>
              </div>
            </dl>
          </div>

          {auctionImageUrl && (
            <div className={styles.cropControls}>
              <div className={styles.presetRow}>
                {Object.entries(PRESETS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    className={`${styles.presetBtn} ${
                      presetKey === key ? styles.presetActive : ""
                    }`}
                    onClick={() => {
                      setPresetKey(key);
                      setCropOffset({ x: 0, y: 0, scale: 1 });
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className={styles.sliderGrid}>
                <label className={styles.sliderLabel}>
                  横位置微調整
                  <input
                    type="range"
                    min="-0.25"
                    max="0.25"
                    step="0.01"
                    value={cropOffset.x}
                    onChange={(e) =>
                      setCropOffset((prev) => ({
                        ...prev,
                        x: Number(e.target.value),
                      }))
                    }
                  />
                </label>
                <label className={styles.sliderLabel}>
                  縦位置微調整
                  <input
                    type="range"
                    min="-0.25"
                    max="0.25"
                    step="0.01"
                    value={cropOffset.y}
                    onChange={(e) =>
                      setCropOffset((prev) => ({
                        ...prev,
                        y: Number(e.target.value),
                      }))
                    }
                  />
                </label>
                <label className={styles.sliderLabel}>
                  切り出し倍率
                  <input
                    type="range"
                    min="0.7"
                    max="1.5"
                    step="0.05"
                    value={cropOffset.scale}
                    onChange={(e) =>
                      setCropOffset((prev) => ({
                        ...prev,
                        scale: Number(e.target.value),
                      }))
                    }
                  />
                </label>
              </div>
            </div>
          )}
        </section>
      )}

      {savedList.length > 0 && (
        <section className={styles.card} aria-label="保存済み一覧">
          <h2 className={styles.sectionTitle}>保存済み（セッション内モック）</h2>
          <ul className={styles.savedList}>
            {savedList.map((item) => (
              <li key={item.id} className={styles.savedItem}>
                <strong>{item.modelName || "名称未設定"}</strong> /{" "}
                {item.vin || "VIN未入力"} / {item.mileage || "走行不明"} /{" "}
                車検: {formatInspection(item.inspectionDate)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isModalOpen && auctionImageUrl && (
        <div
          className={styles.backdrop}
          role="dialog"
          aria-modal="true"
          aria-label="オークションデータ画像拡大表示"
          onClick={() => {
            setIsModalOpen(false);
            setZoom(1);
          }}
        >
          <div
            className={styles.modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>オークションデータ画像</span>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.modalBtn}
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                >
                  －
                </button>
                <span className={styles.zoomText}>{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  className={styles.modalBtn}
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                >
                  ＋
                </button>
                <button
                  type="button"
                  className={styles.modalClose}
                  onClick={() => {
                    setIsModalOpen(false);
                    setZoom(1);
                  }}
                >
                  閉じる
                </button>
              </div>
            </div>

            <div className={styles.modalBody}>
              <img
                src={auctionImageUrl}
                alt="オークション出品票フルサイズ"
                className={styles.modalImg}
                style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
