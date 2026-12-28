/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NARROW } from "./breakpoints";
import { useDataReplaced } from "./linkSync";
import ColorWheel from "./ColorWheel";
import { COLORS, clamp, isDark } from "./scheduleUtils";

const NOTE_WIDTH = 210;
const STORAGE_KEY = "brainDumpNotes";
const DEFAULT_NOTE_COLOR = COLORS.find((c) => c.name === "Butter").value;

// ---- styles ----
const Section = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

const Header = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px var(--side) 12px;
`;

const Label = styled.span`
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const Hint = styled.span`
  font-size: 12px;
  color: #b0b0b0;

  ${NARROW} {
    display: none;
  }
`;

const AddButton = styled.button`
  border: none;
  cursor: pointer;
  background: #1f1f1f;
  color: #fff;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 9px;
`;

const Board = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  margin: 0 var(--side) 26px;
  border-radius: 12px;
  border: 1px solid #f0efec;
  background-color: #fbfaf8;
  background-image: radial-gradient(#e4e2dd 1px, transparent 1px);
  background-size: 22px 22px;
  overflow: hidden;
`;

const Empty = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #bdbdbd;
  font-size: 14px;
  pointer-events: none;
`;

const NoteCard = styled.div`
  position: absolute;
  width: ${NOTE_WIDTH}px;
  background: ${(p) => p.$color};
  border-radius: 4px 4px 4px 14px;
  box-shadow: ${(p) =>
    p.$lifted
      ? "0 2px 4px rgba(20, 20, 20, 0.08), 0 22px 40px -14px rgba(20, 20, 20, 0.35)"
      : "0 1px 2px rgba(20, 20, 20, 0.06), 0 10px 22px -14px rgba(20, 20, 20, 0.3)"};
  transform: rotate(${(p) => (p.$lifted ? 0 : p.$tilt)}deg) scale(${(p) => (p.$lifted ? 1.02 : 1)});
  transition: box-shadow 0.15s ease, transform 0.15s ease;

  &:hover [data-note-tools] {
    opacity: 1;
  }
`;

const Strip = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 26px;
  padding: 0 6px 0 10px;
  cursor: ${(p) => (p.$lifted ? "grabbing" : "grab")};
  touch-action: none;
  user-select: none;
  background: rgba(255, 255, 255, 0.28);
  border-radius: 4px 4px 0 0;
`;

const Grip = styled.span`
  font-size: 12px;
  letter-spacing: -2px;
  color: rgba(0, 0, 0, 0.28);
`;

const Tools = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  opacity: 0;
  transition: opacity 0.12s ease;
`;

const SELECTED_RING = "0 0 0 1.5px #fff, 0 0 0 2.5px #1f1f1f";

const Dot = styled.button`
  width: 12px;
  height: 12px;
  padding: 0;
  border-radius: 50%;
  cursor: pointer;
  background: ${(p) => p.$bg};
  border: 1px solid rgba(0, 0, 0, 0.12);
  box-shadow: ${(p) => (p.$selected ? SELECTED_RING : "none")};
`;

const RemoveButton = styled.button`
  border: none;
  background: transparent;
  cursor: pointer;
  color: rgba(0, 0, 0, 0.35);
  font-size: 17px;
  line-height: 1;
  padding: 0 2px;
  margin-left: 3px;

  &:hover {
    color: rgba(0, 0, 0, 0.7);
  }
`;

const NoteText = styled.textarea`
  display: block;
  width: 100%;
  min-height: 120px;
  resize: none;
  overflow: hidden;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.5;
  color: ${(p) => (p.$dark ? "#fff" : "#1f1f1f")};
  padding: 6px 14px 14px;
  outline: none;

  &::placeholder {
    color: ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.6)" : "rgba(0, 0, 0, 0.3)")};
  }
`;

// ---- helpers ----
function loadNotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

// a small, steady tilt per note so the board feels hand-placed
function tiltFor(id) {
  return ((Math.floor(id) % 7) - 3) * 0.6;
}

// ---- note ----
function Note({ note, boardSize, onChange, onDelete, onLift }) {
  const textRef = useRef(null);
  const dragRef = useRef(null);
  const [dragPos, setDragPos] = useState(null);

  useLayoutEffect(() => {
    const el = textRef.current;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [note.text]);

  // keep at least the top strip on the board so a note can always be grabbed
  const maxX = Math.max(0, boardSize.width - NOTE_WIDTH);
  const maxY = Math.max(0, boardSize.height - 40);
  const pos = dragPos || { x: note.x, y: note.y };
  const x = clamp(pos.x, 0, maxX);
  const y = clamp(pos.y, 0, maxY);

  function handlePointerDown(e) {
    if (e.button !== 0 || e.target.closest("button")) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { dx: e.clientX - x, dy: e.clientY - y };
    setDragPos({ x, y });
    onLift();
  }

  function handlePointerMove(e) {
    if (!dragRef.current) return;
    setDragPos({
      x: clamp(e.clientX - dragRef.current.dx, 0, maxX),
      y: clamp(e.clientY - dragRef.current.dy, 0, maxY),
    });
  }

  function handlePointerUp() {
    if (!dragRef.current) return;
    dragRef.current = null;
    onChange({ x, y });
    setDragPos(null);
  }

  const lifted = dragPos !== null;

  return (
    <NoteCard
      $color={note.color}
      $tilt={tiltFor(note.id)}
      $lifted={lifted}
      style={{ left: x, top: y, zIndex: lifted ? 1000 : note.z }}
      onMouseDown={onLift}
    >
      <Strip
        $lifted={lifted}
        title="Drag to move"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <Grip>⋮⋮</Grip>
        <Tools data-note-tools>
          {COLORS.map((c) => (
            <Dot
              key={c.value}
              title={c.name}
              $bg={c.value}
              $selected={note.color === c.value}
              onClick={() => onChange({ color: c.value })}
            />
          ))}
          <ColorWheel
            value={note.color}
            onChange={(color) => onChange({ color })}
            size={12}
            ring={SELECTED_RING}
          />
          <RemoveButton title="Delete note" onClick={onDelete}>
            &times;
          </RemoveButton>
        </Tools>
      </Strip>
      <NoteText
        ref={textRef}
        $dark={isDark(note.color)}
        autoFocus={!note.text}
        placeholder="Whatever’s on your mind…"
        value={note.text}
        onChange={(e) => onChange({ text: e.target.value })}
      />
    </NoteCard>
  );
}

// ---- board ----
function BrainDump() {
  const [notes, setNotes] = useState(loadNotes);
  const [boardSize, setBoardSize] = useState({ width: 0, height: 0 });
  const boardRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  useDataReplaced(() => setNotes(loadNotes()));

  useLayoutEffect(() => {
    const el = boardRef.current;
    const measure = () => setBoardSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const topZ = notes.reduce((m, n) => Math.max(m, n.z || 0), 0);

  function addNote() {
    // cascade new notes from near the top-left so they never stack exactly
    const step = notes.length % 8;
    const note = {
      id: Date.now(),
      text: "",
      color: DEFAULT_NOTE_COLOR,
      x: 28 + step * 26,
      y: 24 + step * 22,
      z: topZ + 1,
    };
    setNotes((ns) => [...ns, note]);
  }

  function updateNote(id, patch) {
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }

  function deleteNote(id) {
    setNotes((ns) => ns.filter((n) => n.id !== id));
  }

  // bring a note to the front when it is touched
  function lift(id) {
    const note = notes.find((n) => n.id === id);
    if (note && note.z !== topZ) updateNote(id, { z: topZ + 1 });
  }

  return (
    <Section>
      <Header>
        <Label>Brain dump</Label>
        <HeaderRight>
          <Hint>Drag a note by its top edge to move it</Hint>
          <AddButton onClick={addNote}>+ New note</AddButton>
        </HeaderRight>
      </Header>
      <Board ref={boardRef}>
        {notes.length === 0 && <Empty>Nothing here yet. Add a note to start.</Empty>}
        {notes.map((note) => (
          <Note
            key={note.id}
            note={note}
            boardSize={boardSize}
            onChange={(patch) => updateNote(note.id, patch)}
            onDelete={() => deleteNote(note.id)}
            onLift={() => lift(note.id)}
          />
        ))}
      </Board>
    </Section>
  );
}

export default BrainDump;
