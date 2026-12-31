"use client";

import { useState } from "react";
import styles from "./VehicleInput.module.css";

export default function VehicleDataInput() {
  const [vin, setVin] = useState("");
  const [model, setModel] = useState("");
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [records, setRecords] = useState([]);

  const handleOcrTry = async () => {
    if (!file) {
      setStatusMessage("先にオークション用紙画像またはPDFを選択してください。");
      return;
    }

    setLoadingOcr(true);
    setStatusMessage("OCR試行中...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "OCR試行に失敗しました。");
        return;
      }

      if (data.vin && !vin) setVin(data.vin);
      if (data.model && !model) setModel(data.model);
      if (data.remarks && !remarks) setRemarks(data.remarks);
      setStatusMessage(data.message || "OCR試行が完了しました。");
    } catch {
      setStatusMessage("通信エラーが発生しました。");
    } finally {
      setLoadingOcr(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      vin,
      model,
      fileName: file?.name ?? null,
      remarks,
    };

    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage(data.error || "保存に失敗しました。");
        return;
      }

      setRecords((prev) => [data.record, ...prev]);
      setStatusMessage("一時リストに保存しました（本番運用時はDB/ストレージ連携へ切替）。");
      setVin("");
      setModel("");
      setFile(null);
      setRemarks("");
    } catch {
      setStatusMessage("保存通信でエラーが発生しました。");
    }
  };

  return (
    <div className={styles.dataContainer}>
      <h1 className={styles.title}>🚗 車両情報登録システム</h1>
      <p className={styles.subtitle}>オークションや点検データを入力しよう！</p>

      <div className={styles.inputCard}>
        <form className={styles.dataForm} onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="vin">車両識別番号 (VIN)</label>
            <input
              id="vin"
              type="text"
              placeholder="例: ABC123456789"
              value={vin}
              onChange={(e) => setVin(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="model">モデル名</label>
            <input
              id="model"
              type="text"
              placeholder="例: トヨタ プリウス"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="auction-photo">オークション用紙画像アップロード</label>
            <input
              id="auction-photo"
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className={styles.hint}>カメラロールから選ぶか、ここにドラッグ＆ドロップしてね。</p>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="remarks">特記事項・軽微な損傷メモ (手動入力)</label>
            <textarea
              id="remarks"
              placeholder="例: フロントバンパー小規模の擦り傷あり。"
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              required
            />
          </div>

          <div className={styles.formActions}>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleOcrTry}
              disabled={loadingOcr}
            >
              {loadingOcr ? "抽出中..." : "📸 データ抽出を試行 (OCR)"}
            </button>
            <button type="submit" className={styles.btnSubmit}>
              ✅ 全データを保存する
            </button>
          </div>

          {statusMessage && <div className={styles.statusBox}>{statusMessage}</div>}
        </form>

        {records.length > 0 && (
          <div className={styles.recordList}>
            <h2>登録済み一覧（セッション内）</h2>
            {records.map((rec) => (
              <div key={rec.id} className={styles.recordItem}>
                <strong>VIN:</strong> {rec.vin} / <strong>モデル:</strong> {rec.model}
                <br />
                <strong>添付:</strong> {rec.fileName || "なし"} / <strong>メモ:</strong> {rec.remarks}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
