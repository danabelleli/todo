/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useState } from "react";
import DragHandle from "./DragHandle";

const Row = styled.li`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f3f3;
  opacity: ${(props) => (props.$dragging ? 0.4 : 1)};

  &:hover [data-handle] {
    opacity: 1;
  }
`;

const CheckButton = styled.button`
  flex: none;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1.5px solid #cfcfcf;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Check = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin: -1.5px;
  border-radius: 6px;
  background: #1f1f1f;
  color: #fff;
  font-size: 12px;
`;

const Text = styled.span`
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 15px;
  line-height: 1.4;
  color: #161616;
  cursor: text;
  text-decoration: ${(props) => (props.$done ? "line-through" : "none")};
  opacity: ${(props) => (props.$done ? 0.42 : 1)};
`;

const EditInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  border-bottom: 1.5px solid #1f1f1f;
  background: transparent;
  font-family: inherit;
  font-size: 15px;
  line-height: 1.4;
  color: #161616;
  padding: 0;
  margin-bottom: -1.5px;
  outline: none;
`;

const RemoveButton = styled.button`
  flex: none;
  border: none;
  background: transparent;
  cursor: pointer;
  color: #cccccc;
  font-size: 18px;
  line-height: 1;
  padding: 2px 4px;

  &:hover {
    color: #999999;
  }
`;

function TodoItem({ todo, onToggle, onDelete, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.content);
  const [dragging, setDragging] = useState(false);

  function startEditing() {
    setDraft(todo.content);
    setEditing(true);
  }

  function save() {
    const value = draft.trim();
    if (value && value !== todo.content) onEdit(todo.id, value);
    setEditing(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") save();
    if (e.key === "Escape") setEditing(false);
  }

  return (
    <Row $dragging={dragging}>
      {!editing && (
        <DragHandle
          item={{
            source: "todo",
            sourceId: todo.id,
            text: todo.content,
            done: todo.isChecked,
          }}
          onDragStart={() => setDragging(true)}
          onDragEnd={() => setDragging(false)}
        />
      )}
      <CheckButton onClick={() => onToggle(todo.id)}>
        {todo.isChecked && <Check>&#10003;</Check>}
      </CheckButton>
      {editing ? (
        <EditInput
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <Text $done={todo.isChecked} onClick={startEditing}>
          {todo.content}
        </Text>
      )}
      <RemoveButton onClick={() => onDelete(todo.id)}>&times;</RemoveButton>
    </Row>
  );
}

export default TodoItem;
