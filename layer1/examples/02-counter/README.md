# 02 counter

state, render and setState: changes in one tick render once, and data-state lets CSS style the value. / 상태·렌더·setState. 한 tick 안의 여러 변경은 한 번만 렌더하고 data-state로 CSS가 값을 꾸밉니다.

`state`, `render` and `setState`. / 상태, 렌더, setState.

- `e.sender.count += 1` and `setState({ count })` both schedule a render. / 둘 다 렌더를 예약합니다.
- Changes made in the same tick are rendered **once**: "+10" changes the state ten times and renders one time. / 같은 tick의 변경은 **한 번만** 렌더합니다.
- The value's state is written to `data-state`, and CSS colors it. JS has no colors. / 상태는 `data-state`로, 색은 CSS가 정합니다.

Production: `<script src="https://cdn.jsdelivr.net/npm/vfunc@1.4.0/dist/vfunc.min.js" integrity="sha384-XiI7advM9tMX0zvWGUD01s+dlDYuWFFh4zWZsbIc4lcfAfhvD+F6TGutyjsYY+3m" crossorigin="anonymous"></script>` · ESM: `import vf from 'vfunc'`
