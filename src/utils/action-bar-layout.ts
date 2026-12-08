export const ACTION_BAR_BUTTON_WIDTH_MOBILE = 56
export const ACTION_BAR_BUTTON_WIDTH_PC = 64

export const actionBarSlotsForWidth = (
  viewportWidth: number,
  barWidth = Math.min(Math.max(viewportWidth - 32, 0), 600)
): number => {
  const buttonWidth =
    viewportWidth < 768 ? ACTION_BAR_BUTTON_WIDTH_MOBILE : ACTION_BAR_BUTTON_WIDTH_PC
  const slots = Math.floor((Math.max(barWidth - 32, 0) + 16) / (buttonWidth + 16))
  return Math.max(3, Math.min(slots, 8))
}
