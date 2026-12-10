package com.swp391.jlpt.account;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.task.AsyncTaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@Profile("platform")
public class AccountMail {
    private static final Logger LOGGER = LoggerFactory.getLogger(AccountMail.class);

    private final JavaMailSender sender;
    private final AsyncTaskExecutor executor;
    private final String senderAddress;

    public AccountMail(ObjectProvider<JavaMailSender> sender,
                       @Qualifier("applicationTaskExecutor") AsyncTaskExecutor executor,
                       @Value("${jlpt.mail.from:}") String senderAddress) {
        this.sender = sender.getIfAvailable();
        this.executor = executor;
        this.senderAddress = senderAddress;
    }

    public boolean enabled() {
        return sender != null && !senderAddress.isBlank();
    }

    public void send(String recipient, String subject, String content) {
        if (!enabled()) {
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderAddress);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(content);
        try {
            executor.execute(() -> {
                try {
                    sender.send(message);
                } catch (MailException exception) {
                    LOGGER.warn("Komorebi could not send a configured email ({})", exception.getClass().getSimpleName());
                }
            });
        } catch (TaskRejectedException exception) {
            LOGGER.warn("Komorebi could not queue a configured email");
        }
    }
}
