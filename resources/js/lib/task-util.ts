export function getDisplayTaskId(id: number) {
    const taskIdPrefix = 'T';
    const paddedId = String(id).padStart(4, "0");
    return taskIdPrefix + paddedId;
}