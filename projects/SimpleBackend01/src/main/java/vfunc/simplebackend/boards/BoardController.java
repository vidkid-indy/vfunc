// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boards;

import static vfunc.simplebackend.common.Input.body;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.auth.SessionSupport;

/** boards.search, boards.get, boards.save, boards.delete, boards.answer (the public lists are in ContentController). */
@RestController
public class BoardController {

    private final BoardService boards;
    private final SessionSupport session;

    public BoardController(BoardService boards, SessionSupport session) {
        this.boards = boards;
        this.session = session;
    }

    @GetMapping("/api/boards")
    public List<Map<String, Object>> search(@RequestParam Map<String, String> query) {
        session.require();
        return boards.search(query);
    }

    @GetMapping("/api/boards/item")
    public Map<String, Object> get(@RequestParam(name = "id", required = false) String id) {
        return boards.get(id, session.require());
    }

    @PostMapping("/api/boards/save")
    public Map<String, Object> save(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return boards.save(body(p), session.require(), SessionSupport.ip(http));
    }

    @PostMapping("/api/boards/delete")
    public Map<String, Object> delete(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return boards.delete(body(p), session.require(), SessionSupport.ip(http));
    }

    @PostMapping("/api/boards/answer")
    public Map<String, Object> answer(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return boards.answer(body(p), session.requireRole("R_ADMIN"), SessionSupport.ip(http));
    }
}
