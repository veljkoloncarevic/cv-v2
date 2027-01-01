// Countries, with a light shirt and a dark shirt each, so one side is always light and the other always dark.
// A shirt: [shirt, second colour, pattern, shorts, socks]. The first of the two is the one they usually wear.
const TEAMS = [
  ['Serbia', 'SRB', 'dark', ['#a8101c', '#f4f4f4', 'plain', '#7d0b15', '#a8101c'], ['#f6f6f6', '#c6363c', 'band', '#f6f6f6', '#f6f6f6'], ['#c6363c', '#0c4076', '#ffffff'], 'h'],
  ['Argentina', 'ARG', 'light', ['#f4f8fb', '#75b9e8', 'stripes', '#f4f8fb', '#f4f8fb'], ['#1b2550', '#75b9e8', 'plain', '#1b2550', '#1b2550'], ['#75aadb', '#ffffff', '#75aadb'], 'h'],
  ['Brazil', 'BRA', 'light', ['#ffe01b', '#0b7a3b', 'plain', '#dfeaff', '#ffffff'], ['#17358f', '#ffe01b', 'plain', '#17358f', '#17358f'], ['#009c3b', '#ffdf00', '#009c3b'], 'h'],
  ['Croatia', 'CRO', 'light', ['#ffffff', '#e0202c', 'checks', '#ffffff', '#ffffff'], ['#16233f', '#3f67c0', 'checks', '#16233f', '#16233f'], ['#e0202c', '#ffffff', '#171796'], 'h'],
  ['England', 'ENG', 'light', ['#ffffff', '#24357c', 'plain', '#e4e8f2', '#ffffff'], ['#a30f1c', '#ffffff', 'plain', '#7d0b15', '#a30f1c'], ['#ffffff', '#ce1124', '#ffffff'], 'cross'],
  ['France', 'FRA', 'dark', ['#1a2b6d', '#e1000f', 'plain', '#1a2b6d', '#1a2b6d'], ['#ffffff', '#1a2b6d', 'plain', '#ffffff', '#ffffff'], ['#1a2b9c', '#ffffff', '#e1000f'], 'v'],
  ['Germany', 'GER', 'light', ['#ffffff', '#111111', 'band', '#f0f0f0', '#ffffff'], ['#1c1c1f', '#e04a4a', 'band', '#1c1c1f', '#1c1c1f'], ['#111111', '#dd0000', '#ffce00'], 'h'],
  ['Italy', 'ITA', 'dark', ['#1549b0', '#ffffff', 'plain', '#10388a', '#1549b0'], ['#ffffff', '#1549b0', 'plain', '#ffffff', '#ffffff'], ['#009246', '#ffffff', '#ce2b37'], 'v'],
  ['Japan', 'JPN', 'dark', ['#16257a', '#ffffff', 'plain', '#16257a', '#16257a'], ['#ffffff', '#c31432', 'plain', '#ffffff', '#ffffff'], ['#ffffff', '#bc002d', '#ffffff'], 'dot'],
  ['Mexico', 'MEX', 'dark', ['#0a5a3c', '#ffffff', 'plain', '#08452e', '#8d1020'], ['#fff6e4', '#8d1020', 'band', '#fff6e4', '#fff6e4'], ['#006847', '#ffffff', '#ce1126'], 'v'],
  ['Morocco', 'MAR', 'dark', ['#9c1420', '#0a7a4b', 'band', '#9c1420', '#9c1420'], ['#ffffff', '#0a7a4b', 'band', '#ffffff', '#ffffff'], ['#c1272d', '#006233', '#c1272d'], 'dot'],
  ['Netherlands', 'NED', 'light', ['#ff9c2a', '#ffffff', 'plain', '#ffe9cf', '#ff9c2a'], ['#14224c', '#ff9c2a', 'plain', '#14224c', '#14224c'], ['#ae1c28', '#ffffff', '#21468b'], 'h'],
  ['Nigeria', 'NGA', 'dark', ['#08593a', '#ffffff', 'zigzag', '#08593a', '#08593a'], ['#f4fff6', '#1f9a5a', 'zigzag', '#f4fff6', '#f4fff6'], ['#008751', '#ffffff', '#008751'], 'v'],
  ['Portugal', 'POR', 'dark', ['#8f1020', '#0b6a3a', 'halves', '#0b4f2d', '#8f1020'], ['#f3f7f2', '#0b6a3a', 'band', '#f3f7f2', '#f3f7f2'], ['#046a38', '#da291c', '#da291c'], 'v'],
  ['Spain', 'ESP', 'dark', ['#a80f1c', '#ffd400', 'plain', '#16244e', '#a80f1c'], ['#fff3a8', '#a80f1c', 'plain', '#fff3a8', '#fff3a8'], ['#aa151b', '#f1bf00', '#aa151b'], 'h'],
  ['USA', 'USA', 'light', ['#ffffff', '#c22034', 'hoops', '#e9edf6', '#ffffff'], ['#1d2b5c', '#c22034', 'plain', '#1d2b5c', '#1d2b5c'], ['#b22234', '#ffffff', '#3c3b6e'], 'h'],
].map(([name, code, usual, one, two, flag, lie]) => ({ name, code, usual, light: usual === 'light' ? one : two, dark: usual === 'dark' ? one : two, flag, lie }));
const flagCss = ({ flag: [a, b, c], lie }) => lie === 'cross' ? `linear-gradient(90deg,transparent 42%,${b} 42% 58%,transparent 58%),linear-gradient(transparent 38%,${b} 38% 62%,transparent 62%),${a}`
  : lie === 'dot' ? `radial-gradient(circle,${b} 30%,transparent 32%),${a}` : `linear-gradient(${lie === 'v' ? 90 : 180}deg,${a} 33.3%,${b} 33.3% 66.6%,${c} 66.6%)`;
