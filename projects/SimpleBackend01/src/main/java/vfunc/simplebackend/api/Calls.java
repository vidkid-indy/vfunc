// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.api;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpMethod;

/**
 * The calls of the front end: name, method, path and who may make the call. It is the one table that
 * the security reads (every path under /api that is not here is answered with 404, every path that
 * is here is refused to whoever the access level does not allow, before any code of the call runs),
 * and the contract test compares it with js/api/routes.js of SimpleFrontend01. A call has to be
 * added here to exist.
 */
public final class Calls {

    /** Who may make a call. CALL-specific rules (the writer of a post …) are checked in the service too. */
    public enum Access { PUBLIC, USER, ADMIN_OR_DEV, ADMIN }

    public record Call(String name, HttpMethod method, String path, Access access) {
    }

    public static final List<Call> ALL = List.of(
        new Call("auth.login", HttpMethod.POST, "/api/auth/login", Access.PUBLIC),
        new Call("auth.logout", HttpMethod.POST, "/api/auth/logout", Access.PUBLIC),
        new Call("auth.me", HttpMethod.GET, "/api/auth/me", Access.USER),
        new Call("auth.register", HttpMethod.POST, "/api/auth/register", Access.PUBLIC),
        new Call("auth.resetPassword", HttpMethod.POST, "/api/auth/reset-password", Access.PUBLIC),
        new Call("otp.send", HttpMethod.POST, "/api/otp/send", Access.PUBLIC),
        new Call("otp.verify", HttpMethod.POST, "/api/otp/verify", Access.PUBLIC),
        new Call("menus.mine", HttpMethod.GET, "/api/menus/mine", Access.USER),
        new Call("codes.groups", HttpMethod.GET, "/api/codes/groups", Access.USER),
        new Call("codes.list", HttpMethod.GET, "/api/codes", Access.USER),
        new Call("codes.saveGroup", HttpMethod.POST, "/api/codes/groups/save", Access.ADMIN),
        new Call("codes.deleteGroup", HttpMethod.POST, "/api/codes/groups/delete", Access.ADMIN),
        new Call("codes.saveCode", HttpMethod.POST, "/api/codes/save", Access.ADMIN),
        new Call("codes.deleteCode", HttpMethod.POST, "/api/codes/delete", Access.ADMIN),
        new Call("roles.list", HttpMethod.GET, "/api/roles", Access.USER),
        new Call("roles.save", HttpMethod.POST, "/api/roles/save", Access.ADMIN),
        new Call("roles.delete", HttpMethod.POST, "/api/roles/delete", Access.ADMIN),
        new Call("rolemenus.get", HttpMethod.GET, "/api/rolemenus", Access.USER),
        new Call("rolemenus.save", HttpMethod.POST, "/api/rolemenus/save", Access.ADMIN),
        new Call("users.search", HttpMethod.GET, "/api/users", Access.ADMIN),
        new Call("users.save", HttpMethod.POST, "/api/users/save", Access.ADMIN),
        new Call("users.delete", HttpMethod.POST, "/api/users/delete", Access.ADMIN),
        new Call("users.setStatus", HttpMethod.POST, "/api/users/status", Access.ADMIN),
        new Call("users.unlock", HttpMethod.POST, "/api/users/unlock", Access.ADMIN),
        new Call("menus.all", HttpMethod.GET, "/api/menus", Access.ADMIN),
        new Call("menus.save", HttpMethod.POST, "/api/menus/save", Access.ADMIN),
        new Call("menus.delete", HttpMethod.POST, "/api/menus/delete", Access.ADMIN),
        new Call("menus.move", HttpMethod.POST, "/api/menus/move", Access.ADMIN),
        new Call("me.save", HttpMethod.POST, "/api/me/save", Access.USER),
        new Call("licenses.public", HttpMethod.GET, "/api/licenses/public", Access.PUBLIC),
        new Call("config.all", HttpMethod.GET, "/api/config", Access.ADMIN),
        new Call("config.save", HttpMethod.POST, "/api/config/save", Access.ADMIN),
        new Call("sysmessages.list", HttpMethod.GET, "/api/sysmessages", Access.ADMIN),
        new Call("sysmessages.save", HttpMethod.POST, "/api/sysmessages/save", Access.ADMIN),
        new Call("sysmessages.delete", HttpMethod.POST, "/api/sysmessages/delete", Access.ADMIN),
        new Call("dictionary.list", HttpMethod.GET, "/api/dictionary/all", Access.ADMIN),
        new Call("dictionary.save", HttpMethod.POST, "/api/dictionary/save", Access.ADMIN),
        new Call("dictionary.delete", HttpMethod.POST, "/api/dictionary/delete", Access.ADMIN),
        new Call("licenses.list", HttpMethod.GET, "/api/licenses", Access.USER),
        new Call("licenses.save", HttpMethod.POST, "/api/licenses/save", Access.ADMIN),
        new Call("licenses.delete", HttpMethod.POST, "/api/licenses/delete", Access.ADMIN),
        new Call("apis.search", HttpMethod.GET, "/api/apis", Access.ADMIN_OR_DEV),
        new Call("apis.groups", HttpMethod.GET, "/api/apis/groups", Access.ADMIN_OR_DEV),
        new Call("apis.history", HttpMethod.GET, "/api/apis/history", Access.ADMIN_OR_DEV),
        new Call("apis.save", HttpMethod.POST, "/api/apis/save", Access.ADMIN_OR_DEV),
        new Call("apis.delete", HttpMethod.POST, "/api/apis/delete", Access.ADMIN),
        new Call("apis.import", HttpMethod.POST, "/api/apis/import", Access.ADMIN_OR_DEV),
        new Call("batch.jobs", HttpMethod.GET, "/api/batch/jobs", Access.ADMIN),
        new Call("batch.run", HttpMethod.POST, "/api/batch/run", Access.ADMIN),
        new Call("batch.logs", HttpMethod.GET, "/api/batch/logs", Access.ADMIN),
        new Call("privacy.logs", HttpMethod.GET, "/api/privacy/logs", Access.ADMIN),
        new Call("migration.tables", HttpMethod.GET, "/api/migration/tables", Access.ADMIN),
        new Call("migration.run", HttpMethod.POST, "/api/migration/run", Access.ADMIN),
        new Call("accesslogs.search", HttpMethod.GET, "/api/accesslogs", Access.ADMIN),
        new Call("logs.visit", HttpMethod.POST, "/api/logs/visit", Access.USER),
        new Call("menulogs.summary", HttpMethod.GET, "/api/menulogs", Access.ADMIN),
        new Call("config.public", HttpMethod.GET, "/api/config/public", Access.PUBLIC),
        new Call("dictionary.byLang", HttpMethod.GET, "/api/dictionary", Access.PUBLIC),
        new Call("sysmessages.active", HttpMethod.GET, "/api/sysmessages/active", Access.PUBLIC),
        new Call("boards.latest", HttpMethod.GET, "/api/boards/latest", Access.PUBLIC),
        new Call("boards.popups", HttpMethod.GET, "/api/boards/popups", Access.USER),
        new Call("boards.search", HttpMethod.GET, "/api/boards", Access.USER),
        new Call("boards.get", HttpMethod.GET, "/api/boards/item", Access.USER),
        new Call("boards.save", HttpMethod.POST, "/api/boards/save", Access.USER),
        new Call("boards.delete", HttpMethod.POST, "/api/boards/delete", Access.USER),
        new Call("boards.answer", HttpMethod.POST, "/api/boards/answer", Access.ADMIN),
        new Call("dashboard.stats", HttpMethod.GET, "/api/dashboard/stats", Access.USER)
    );

    private static final Map<String, Call> BY_KEY = ALL.stream().collect(Collectors.toUnmodifiableMap(
            c -> key(c.method(), c.path()), Function.identity()));

    private Calls() {
    }

    private static String key(HttpMethod method, String path) {
        return method.name() + " " + path;
    }

    /** The call of a request, or empty when this method and path are not a call of the front end. */
    public static Optional<Call> find(String method, String path) {
        return Optional.ofNullable(BY_KEY.get(method + " " + path));
    }

    public static List<Call> withAccess(Access access) {
        return Arrays.stream(ALL.toArray(new Call[0])).filter(c -> c.access() == access).toList();
    }
}
