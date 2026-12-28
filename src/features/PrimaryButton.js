import styled from "styled-components";

// The dark action button shared by "Add" and "Done", so they always match.
const PrimaryButton = styled.button`
  flex: none;
  border: none;
  cursor: pointer;
  background: #1f1f1f;
  color: #fff;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  padding: 8px 18px;
  border-radius: 9px;
`;

export default PrimaryButton;
