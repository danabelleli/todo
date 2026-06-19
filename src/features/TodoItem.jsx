/* eslint-disable react/prop-types */
import styled from "styled-components";

const Row = styled.li`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f3f3;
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
  font-size: 15px;
  color: #161616;
  text-decoration: ${(props) => (props.$done ? "line-through" : "none")};
  opacity: ${(props) => (props.$done ? 0.42 : 1)};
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

function TodoItem({ todo, onToggle, onDelete }) {
  return (
    <Row>
      <CheckButton onClick={() => onToggle(todo.id)}>
        {todo.isChecked && <Check>&#10003;</Check>}
      </CheckButton>
      <Text $done={todo.isChecked}>{todo.content}</Text>
      <RemoveButton onClick={() => onDelete(todo.id)}>&times;</RemoveButton>
    </Row>
  );
}

export default TodoItem;
