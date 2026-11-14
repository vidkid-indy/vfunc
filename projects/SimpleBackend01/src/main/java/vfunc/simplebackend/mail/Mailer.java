// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.mail;

/** Sends one plain-text mail. Which implementation runs is decided by simplebackend.mail.mode. */
public interface Mailer {
    void send(String to, String subject, String body);
}
