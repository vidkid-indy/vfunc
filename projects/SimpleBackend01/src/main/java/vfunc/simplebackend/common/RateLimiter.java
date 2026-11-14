// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.common;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.api.ApiException;

/**
 * A sliding-window counter in memory: at most `max` events per `window` for a key (a client address,
 * a target of a one-time code). One server process; a cluster would keep this in a shared store.
 */
@Component
public class RateLimiter implements Resettable {

    private static final int MAX_KEYS = 20000;

    private final Map<String, ArrayDeque<Long>> hits = new ConcurrentHashMap<>();

    /** Counts an event and throws 429 when the key is over the limit. */
    public void check(String key, int max, Duration window) {
        if (hits.size() > MAX_KEYS) {
            hits.clear(); // an attack with many keys must not grow the memory without end
        }
        long now = System.currentTimeMillis();
        ArrayDeque<Long> queue = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && queue.peekFirst() < now - window.toMillis()) {
                queue.pollFirst();
            }
            if (queue.size() >= max) {
                throw new ApiException(429, "TOO_MANY_REQUESTS", "Too many requests: try again later.");
            }
            queue.addLast(now);
        }
    }

    @Override
    public void reset() {
        hits.clear();
    }
}
