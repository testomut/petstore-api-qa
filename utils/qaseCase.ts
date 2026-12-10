export function qaseCase(id: number) {
  return { annotation: { type: 'QaseId', description: String(id) } };
}
