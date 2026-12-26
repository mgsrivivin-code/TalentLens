import { useState, type FormEvent } from "react";
import { apiRequest } from "../services/api";

export interface SavedCandidate {
  id: string;
  name: string;
  email: string;
  resumeVersion: number;
}

interface Props {
  candidate: SavedCandidate;
  analysisError: string;
  onSaved: (candidate: SavedCandidate) => void;
  onViewRanking: () => void;
}

export default function CandidateCard({ candidate, analysisError, onSaved, onViewRanking }: Props) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(candidate.name);
  const [email, setEmail] = useState(candidate.email);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const startEditing = () => {
    setName(candidate.name);
    setEmail(candidate.email);
    setError("");
    setEditing(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = await apiRequest<{ candidate: { fullName: string; email?: string } }>(
        `/candidates/${candidate.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: name, email: email.trim() }),
        },
      );
      onSaved({ ...candidate, name: data.candidate.fullName, email: data.candidate.email ?? "" });
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="savedCandidate" id="saved-candidate">
      {analysisError && <div className="alert error">⚠️ AI analysis failed: {analysisError}</div>}
      {editing ? (
        <form onSubmit={save} className="savedRow">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="submit" className="clearButton" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          <button type="button" className="clearButton" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      ) : (
        <div className="savedRow">
          <div>
            <strong>{candidate.name || "Name not detected"}</strong>
            <div className="savedMeta">
              {candidate.email || "No email"} • Resume version {candidate.resumeVersion} • ID {candidate.id}
            </div>
          </div>
          <button type="button" className="clearButton" onClick={startEditing}>
            {candidate.name ? "Edit details" : "Add name"}
          </button>
          <button type="button" className="clearButton" onClick={onViewRanking}>View ranking</button>
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
    </section>
  );
}
