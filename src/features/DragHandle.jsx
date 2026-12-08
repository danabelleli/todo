/* eslint-disable react/prop-types */
import styled from "styled-components";
import { clearDragItem, setDragItem } from "./scheduleUtils";

// The ⋮⋮ grip shown to the left of a row on hover. The row it sits in needs
// `position: relative` and a `&:hover [data-handle] { opacity: 1; }` rule.
const Grip = styled.span`
  position: absolute;
  left: -20px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  padding: 4px 0;
  text-align: center;
  font-size: 12px;
  letter-spacing: -2px;
  color: #bdbdbd;
  cursor: grab;
  opacity: 0;
  user-select: none;
  transition: opacity 0.12s ease;

  &:hover {
    color: #777;
  }
`;

function DragHandle({ item, title = "Drag onto a schedule block", onDragStart, onDragEnd }) {
  return (
    <Grip
      data-handle
      draggable
      title={title}
      onDragStart={(e) => {
        setDragItem(e, item);
        onDragStart?.();
      }}
      onDragEnd={() => {
        clearDragItem();
        onDragEnd?.();
      }}
    >
      ⋮⋮
    </Grip>
  );
}

export default DragHandle;
