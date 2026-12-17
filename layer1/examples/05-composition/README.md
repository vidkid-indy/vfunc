# 05 composition

childs slots: children move into new layout markup with state and listeners kept, and are destroyed with the layout. / childs 슬롯: 레이아웃이 다시 렌더해도 자식은 상태와 리스너를 유지한 채 옮겨지고, 레이아웃을 destroy하면 함께 정리됩니다.

- `childs: [{ targetId: 'main', component }]` puts a child into the element with that id (a slot). / 자식을 해당 id 요소(슬롯)에 붙입니다.
- When the layout renders again ("Rename layout"), children are **moved** back into the new markup: their state and listeners stay. Click +1, then rename: the counts remain. / 레이아웃이 다시 렌더하면 자식은 새 마크업으로 **옮겨지고** 상태와 리스너가 유지됩니다.
- `innerHTML` is for fixed markup you wrote; for data use `render` with `vf.html`. / `innerHTML`은 직접 작성한 고정 마크업용입니다.
- `layout.destroy()` destroys the instances in `childs` first, then calls `onDestroy`. Only instances you mounted yourself, outside `childs`, need a `destroy()` in `onDestroy`. / `layout.destroy()`는 `childs`의 인스턴스를 먼저 정리한 뒤 `onDestroy`를 부릅니다. `childs` 밖에서 직접 mount한 인스턴스만 `onDestroy`에서 정리하세요.

Production CDN and ESM lines: see [01 hello](../01-hello/README.md).
