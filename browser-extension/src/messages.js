export const DUPLICATE_MESSAGE = 'This URL is already saved in LinkVault.';

export function duplicateDetails(error) {
  if (error?.status !== 409 || error?.problem?.code !== 'duplicate_bookmark') return null;
  return error.problem.existingBookmark || null;
}
