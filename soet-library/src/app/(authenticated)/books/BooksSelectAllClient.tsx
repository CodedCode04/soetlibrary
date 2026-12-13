"use client";

import { useState } from "react";

type BooksSelectAllClientProps = {
  formId: string;
};

export default function BooksSelectAllClient({ formId }: BooksSelectAllClientProps) {
  const [checked, setChecked] = useState(false);

  const handleToggle = (nextValue: boolean) => {
    const form = document.getElementById(formId);
    if (!form) {
      setChecked(nextValue);
      return;
    }

    const inputs = form.querySelectorAll<HTMLInputElement>("input[type='checkbox'][name='ids']");
    inputs.forEach((input) => {
      input.checked = nextValue;
    });
    setChecked(nextValue);
  };

  return (
    <label className="catalog-select-all">
      <input
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(event) => handleToggle(event.target.checked)}
      />
      Select All
    </label>
  );
}
