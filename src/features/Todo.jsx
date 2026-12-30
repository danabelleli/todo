/* eslint-disable react/prop-types */
import styled from "styled-components";
import TodoItem from "./TodoItem";
import { useEffect, useState } from "react";
import { STACKED } from "./breakpoints";
import PrimaryButton from "./PrimaryButton";
import { broadcastDropped, useDataReplaced, useDropSync, useReturnSync } from "./linkSync";
import { hasBlockTaskDrag, readDroppedTodo } from "./scheduleUtils";

const Section = styled.div`
  flex: 1 0 0;
  min-height: 240px; /* on short windows the whole column scrolls instead */
  display: flex;
  flex-direction: column;
  padding: 14px var(--side) 16px;
  border-top: 1px solid #efefef;
  outline: ${(p) => (p.$dropping ? "2px dashed #9a9a9a" : "none")};
  outline-offset: -6px;
  border-radius: 10px;

  ${STACKED} {
    flex: none;
    min-height: 0;
  }
`;

const Header = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const Label = styled.span`
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #161616;
  font-weight: 600;
`;

const Count = styled.span`
  font-size: 13px;
  color: #b0b0b0;
`;

const Form = styled.form`
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
`;

const Input = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  border-bottom: 1.5px solid #e7e7e7;
  background: transparent;
  padding: 9px 4px;
  font-size: 15px;
  color: #161616;
  font-family: inherit;
  outline: none;

  &:focus {
    border-bottom-color: #1f1f1f;
  }

  &::placeholder {
    color: #bdbdbd;
  }
`;

const List = styled.ul`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  margin: 0 -6px 0 -22px;
  padding: 0 6px 0 22px;

  ${STACKED} {
    max-height: 45vh;
  }
`;

const Empty = styled.div`
  padding: 22px 0;
  text-align: center;
  color: #bdbdbd;
  font-size: 14px;
`;

const ClearButton = styled.button`
  flex: none;
  align-self: flex-start;
  margin-top: 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  color: #a0a0a0;
  padding: 0;
`;

// storageKey is "todos" or "weeklyTodos"; only the list on screen is active
function Todo({ storageKey, label, active }) {
  const [todos, setTodos] = useState([]);
  const [content, setContent] = useState("");
  const [dropping, setDropping] = useState(false);

  useEffect(() => {
    const savedTodos = localStorage.getItem(storageKey);
    if (savedTodos) {
      setTodos(JSON.parse(savedTodos));
    }
  }, [storageKey]);

  useDataReplaced(() => setTodos(JSON.parse(localStorage.getItem(storageKey)) || []));

  function handleAddTodo(todo) {
    setTodos((todos) => {
      const updatedTodos = [...todos, todo];
      localStorage.setItem(storageKey, JSON.stringify(updatedTodos));
      return updatedTodos;
    });
  }

  function handleToggle(id) {
    setTodos((todos) => {
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, isChecked: !todo.isChecked } : todo
      );
      localStorage.setItem(storageKey, JSON.stringify(updatedTodos));
      return updatedTodos;
    });
  }

  // a to-do dragged into a schedule block moves there
  useDropSync((item) => {
    if (item.source === "todo") handleDelete(item.sourceId);
  });

  // unfinished tasks come back when a block is deleted or the schedule is cleared
  useReturnSync((texts) => {
    if (!active) return;
    texts.forEach((content) =>
      handleAddTodo({ content, isChecked: false, id: Date.now() + Math.random() })
    );
  });

  // a task dragged out of a schedule block becomes a to-do again
  function handleDropFromBlock(e) {
    setDropping(false);
    const item = readDroppedTodo(e);
    if (!item || item.source !== "block") return;
    e.preventDefault();
    handleAddTodo({ content: item.text, isChecked: !!item.done, id: Date.now() });
    broadcastDropped(item);
  }

  function handleDelete(id) {
    setTodos((todos) => {
      const updatedTodos = todos.filter((todo) => todo.id !== id);
      localStorage.setItem(storageKey, JSON.stringify(updatedTodos));
      return updatedTodos;
    });
  }

  function handleEdit(id, content) {
    setTodos((todos) => {
      const updatedTodos = todos.map((todo) =>
        todo.id === id ? { ...todo, content } : todo
      );
      localStorage.setItem(storageKey, JSON.stringify(updatedTodos));
      return updatedTodos;
    });
  }

  function handleDeleteAll() {
    localStorage.removeItem(storageKey);
    setTodos([]);
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!content) return;

    const newTodo = { content, isChecked: false, id: Date.now() };

    handleAddTodo(newTodo);
    setContent("");
  }

  const left = todos.filter((todo) => !todo.isChecked).length;
  const countLabel =
    todos.length === 0 ? "" : left === 0 ? "all done" : `${left} left`;

  return (
    <Section
      $dropping={dropping}
      onDragOver={(e) => {
        if (!hasBlockTaskDrag(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (!dropping) setDropping(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDropping(false);
      }}
      onDrop={handleDropFromBlock}
    >
      <Header>
        <Label>{label}</Label>
        <Count>{countLabel}</Count>
      </Header>

      <Form onSubmit={handleSubmit}>
        <Input
          type="text"
          placeholder="Add a to-do…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <PrimaryButton type="submit">Add</PrimaryButton>
      </Form>

      <List>
        {todos.map((todo) => (
          <TodoItem
            todo={todo}
            key={todo.id}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onEdit={handleEdit}
          />
        ))}
        {todos.length === 0 && <Empty>Nothing yet.</Empty>}
      </List>

      {todos.length > 0 && (
        <ClearButton onClick={handleDeleteAll}>Clear all</ClearButton>
      )}
    </Section>
  );
}

export default Todo;
