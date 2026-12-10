-- An application instance may run the due-soon sweep concurrently with another instance.
CREATE UNIQUE INDEX ux_assignment_due_soon_per_member ON notification (recipient_id, link_path)
    WHERE event_type = 'ASSIGNMENT_DUE_SOON';
