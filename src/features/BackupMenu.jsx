import styled from "styled-components";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getSyncProblem } from "./chromeSync";
import { exportBackup, readBackup, restoreBackup } from "./backup";
import PrimaryButton from "./PrimaryButton";

const PANEL_WIDTH = 270;

const Trigger = styled.button`
  align-self: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: ${(p) => (p.$open ? "rgba(0, 0, 0, 0.06)" : "transparent")};
  color: #8a8a8a;
  font-size: 17px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: rgba(0, 0, 0, 0.06);
    color: #161616;
  }
`;

const Panel = styled.div`
  position: fixed;
  z-index: 1000;
  width: ${PANEL_WIDTH}px;
  padding: 8px;
  background: #ffffff;
  border: 1px solid #ecebe8;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 16px 40px -16px rgba(20, 20, 20, 0.25);
  font-family: "Work Sans", system-ui, sans-serif;
  font-size: 14px;
  color: #161616;
`;

const Choice = styled.button`
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font: inherit;
  font-weight: 500;
  color: inherit;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: #f8f7f5;
  }
`;

const Small = styled.span`
  display: block;
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 400;
  line-height: 1.45;
  color: #8a8a8a;
`;

const Problem = styled.div`
  padding: 6px 12px 8px;
  font-size: 12.5px;
  line-height: 1.45;
  color: #b4544a;
`;

const Confirm = styled.div`
  padding: 8px 10px 6px;
  font-weight: 500;
`;

const Buttons = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 14px;
`;

const Cancel = styled.button`
  border: none;
  background: transparent;
  padding: 6px 0;
  font: inherit;
  font-size: 13px;
  font-weight: 400;
  color: #8a8a8a;
  cursor: pointer;
`;

const count = (list, one) => {
  const n = (list || []).length;
  return `${n} ${one}${n === 1 ? "" : "s"}`;
};

function describe({ savedAt, data }) {
  const when = new Date(savedAt);
  const date = Number.isNaN(when.getTime())
    ? "This backup"
    : `The backup from ${when.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;
  return `${date} has ${count([...(data.todos || []), ...(data.weeklyTodos || [])], "to-do")}, ${count(data.scheduleEvents, "schedule block")} and ${count(data.brainDumpNotes, "note")}. It will replace everything in Alba now.`;
}

const SYNC_MESSAGES = {
  tooBig: (
    <Problem>
      A very long note is too big for Chrome to sync. It’s saved on this computer only.
    </Problem>
  ),
  failed: (
    <Problem>
      Chrome couldn’t sync right now. Everything is saved on this computer, and Alba will try
      again.
    </Problem>
  ),
};

// The quiet "⋯" under the side tabs: save a backup, or load one.
function BackupMenu() {
  const [pos, setPos] = useState(null); // panel position, null when closed
  const [backup, setBackup] = useState(null); // chosen file, waiting for a yes
  const [failed, setFailed] = useState(false);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const fileRef = useRef(null);
  const open = pos !== null;

  function toggle() {
    if (open) return setPos(null);
    const r = triggerRef.current.getBoundingClientRect();
    setBackup(null);
    setFailed(false);
    setPos({
      right: Math.max(8, window.innerWidth - r.right),
      ...(window.innerHeight - r.bottom > 200
        ? { top: r.bottom + 6 }
        : { bottom: window.innerHeight - r.top + 6 }),
    });
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    function onDown(e) {
      if (!panelRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) {
        close();
      }
    }
    function onKey(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    }
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  async function handleFile(e) {
    const file = e.target.files[0];
    e.target.value = ""; // so the same file can be picked again
    if (!file) return;
    const result = await readBackup(file);
    setBackup(result);
    setFailed(!result);
  }

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        title="Backup"
        aria-label="Backup"
        $open={open}
        onClick={toggle}
      >
        ⋯
      </Trigger>
      {open &&
        createPortal(
          <Panel ref={panelRef} style={pos}>
            {backup ? (
              <Confirm>
                Replace everything?
                <Small>{describe(backup)}</Small>
                <Buttons>
                  <Cancel type="button" onClick={() => setBackup(null)}>
                    Cancel
                  </Cancel>
                  <PrimaryButton type="button" onClick={() => restoreBackup(backup)}>
                    Replace
                  </PrimaryButton>
                </Buttons>
              </Confirm>
            ) : (
              <>
                <Choice
                  type="button"
                  onClick={() => {
                    exportBackup();
                    setPos(null);
                  }}
                >
                  Save a backup
                  <Small>Puts your whole planner in one file</Small>
                </Choice>
                <Choice type="button" onClick={() => fileRef.current.click()}>
                  Restore a backup
                  <Small>Brings back a file you saved here</Small>
                </Choice>
                {failed && (
                  <Problem>That file isn’t an Alba backup. Nothing was changed.</Problem>
                )}
                {SYNC_MESSAGES[getSyncProblem()]}
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={handleFile}
            />
          </Panel>,
          document.body
        )}
    </>
  );
}

export default BackupMenu;
