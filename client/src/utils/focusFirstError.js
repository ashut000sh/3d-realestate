// A form was refused: put the cursor in the first box with an error, so nobody has to look for it.
//   setErrors(found);
//   if (Object.keys(found).length > 0) return focusFirstError(event.currentTarget);
export function focusFirstError(form) {
  // After React has drawn the errors
  requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
}
