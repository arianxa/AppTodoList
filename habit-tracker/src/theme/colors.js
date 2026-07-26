import { lightTheme, darkTheme } from './themes';

let currentTheme = 'light';
let currentColors = lightTheme;

export function setThemeColors(theme = 'light') {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  currentColors = currentTheme === 'dark' ? darkTheme : lightTheme;
}

export const colors = new Proxy({}, {
  get(_target, prop) {
    return currentColors[prop] ?? lightTheme[prop] ?? undefined;
  },
});