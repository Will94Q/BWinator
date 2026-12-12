/* 頭像：依主題畫風使用 img/<畫風>/avatar-*.webp；「未選」用內建問號 */
(function (root) {
  'use strict';
  var INK = '#3B2F28', FACE = '#FFF6EA', BLUSH = '#F2A7A0';
  var KINDS = {
    cat: '<path d="M9 17L12 6l7 6z" fill="' + FACE + '"/><path d="M31 17L28 6l-7 6z" fill="' + FACE + '"/><circle cx="20" cy="23" r="12" fill="' + FACE + '"/><circle cx="15.8" cy="22" r="1.7" fill="' + INK + '"/><circle cx="24.2" cy="22" r="1.7" fill="' + INK + '"/><path d="M19 25.2h2l-1 1.3z" fill="' + INK + '"/><path d="M17.8 27.4q2.2 1.6 4.4 0" stroke="' + INK + '" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="13" cy="26" r="1.7" fill="' + BLUSH + '"/><circle cx="27" cy="26" r="1.7" fill="' + BLUSH + '"/>',
    bear: '<circle cx="11" cy="13" r="5" fill="' + FACE + '"/><circle cx="29" cy="13" r="5" fill="' + FACE + '"/><circle cx="20" cy="23" r="12" fill="' + FACE + '"/><circle cx="15.5" cy="21" r="1.7" fill="' + INK + '"/><circle cx="24.5" cy="21" r="1.7" fill="' + INK + '"/><ellipse cx="20" cy="27" rx="4.6" ry="3.6" fill="#EAD7C0"/><ellipse cx="20" cy="25.8" rx="1.7" ry="1.2" fill="' + INK + '"/><path d="M18.6 28.4q1.4 1 2.8 0" stroke="' + INK + '" stroke-width="1.1" fill="none" stroke-linecap="round"/>',
    rabbit: '<ellipse cx="15" cy="10" rx="3.4" ry="8.5" fill="' + FACE + '"/><ellipse cx="25" cy="10" rx="3.4" ry="8.5" fill="' + FACE + '"/><ellipse cx="15" cy="10.5" rx="1.5" ry="5.5" fill="#F2B8B0"/><ellipse cx="25" cy="10.5" rx="1.5" ry="5.5" fill="#F2B8B0"/><circle cx="20" cy="25" r="11" fill="' + FACE + '"/><circle cx="16" cy="24" r="1.6" fill="' + INK + '"/><circle cx="24" cy="24" r="1.6" fill="' + INK + '"/><ellipse cx="20" cy="27" rx="1.3" ry="1" fill="#E58C84"/><path d="M18.4 28.8q1.6 1.2 3.2 0" stroke="' + INK + '" stroke-width="1.1" fill="none" stroke-linecap="round"/>',
    dog: '<circle cx="20" cy="22" r="12" fill="' + FACE + '"/><path d="M9 12c-3 5-2 11 2 13 2-4 2-9 1-13z" fill="#9C7356"/><path d="M31 12c3 5 2 11-2 13-2-4-2-9-1-13z" fill="#9C7356"/><circle cx="15.8" cy="21" r="1.7" fill="' + INK + '"/><circle cx="24.2" cy="21" r="1.7" fill="' + INK + '"/><ellipse cx="20" cy="25.6" rx="2" ry="1.4" fill="' + INK + '"/><path d="M20 27v1.2M17.8 28.6q2.2 1.4 4.4 0" stroke="' + INK + '" stroke-width="1.1" fill="none" stroke-linecap="round"/>',
    frog: '<ellipse cx="20" cy="25" rx="13" ry="10" fill="' + FACE + '"/><circle cx="13.5" cy="15" r="5" fill="' + FACE + '"/><circle cx="26.5" cy="15" r="5" fill="' + FACE + '"/><circle cx="13.5" cy="15" r="2" fill="' + INK + '"/><circle cx="26.5" cy="15" r="2" fill="' + INK + '"/><path d="M14 25q6 4.5 12 0" stroke="' + INK + '" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="11" cy="24" r="1.6" fill="' + BLUSH + '"/><circle cx="29" cy="24" r="1.6" fill="' + BLUSH + '"/>',
    none: '<path d="M16.5 16a3.6 3.6 0 0 1 7 1.2c0 2.4-3.5 3.2-3.5 4.6" stroke="#8A7A6E" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="20" cy="26.5" r="1.3" fill="#8A7A6E"/>'
  };
  var NAMES = { cat: '貓', bear: '熊', rabbit: '兔子', dog: '狗', frog: '青蛙' };
  var COLORS = [['#C9513A', '珊瑚'], ['#F4C14E', '芥末黃'], ['#9CCFB4', '鼠尾草綠'], ['#9DB8E8', '霧藍'], ['#D7A6D9', '藕紫'], ['#B89A7E', '可可']];

  // 把成員顏色調淡當圓底，插圖才看得清楚
  function tint(hex, t) {
    var h = String(hex || '#C9513A').replace('#', ''), out = '#';
    for (var i = 0; i < 3; i++) { var v = parseInt(h.substr(i * 2, 2), 16); v = Math.round(v + (255 - v) * t); out += ('0' + v.toString(16)).slice(-2); }
    return out;
  }
  var STYLES = ['bookshop', 'playful', 'quiet'];
  function curStyle() { var v = document.documentElement.getAttribute('data-style'); return STYLES.indexOf(v) >= 0 ? v : 'bookshop'; }
  // 頭像：目前主題畫風的插圖（ChatGPT 素材包），放在成員顏色的淡色圓底上
  function svg(kind, color, size, style, photo) {
    if (photo && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(photo))
      return '<span class="av av-photo" style="width:' + size + 'px;height:' + size + 'px;border:' + (size >= 40 ? 2 : 1.5) + 'px solid ' + tint(color, .15) + '"><img src="' + photo + '" alt="" aria-hidden="true" draggable="false"></span>';
    var k = KINDS[kind] && kind !== 'none' ? kind : 'none';
    if (k === 'none') return '<span class="av" style="width:' + size + 'px;height:' + size + 'px;background:var(--soft)"><svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' + KINDS.none + '</svg></span>';
    return '<span class="av av-img" style="width:' + size + 'px;height:' + size + 'px;background:' + tint(color, .55) + ';box-shadow:inset 0 0 0 ' + (size >= 40 ? 2 : 1.5) + 'px ' + tint(color, .15) + '">' +
      '<img src="img/' + (STYLES.indexOf(style) >= 0 ? style : curStyle()) + '/avatar-' + k + '.webp" alt="" aria-hidden="true" decoding="async" draggable="false"></span>';
  }
  root.BWAvatar = { svg: svg, kinds: ['cat', 'bear', 'rabbit', 'dog', 'frog'], names: NAMES, colors: COLORS, tint: tint };
})(window);
