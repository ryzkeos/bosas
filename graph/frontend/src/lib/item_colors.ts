export const ITEM_COLORS = ['#d9480f', '#7b3fb3', '#0f8a5f', '#c2255c', '#8a6d00', '#b5541c', '#6741d9', '#5f3dc4', '#2b8a3e', '#a61e4d'];

export const item_color = (index: number) => ITEM_COLORS[index % ITEM_COLORS.length];
