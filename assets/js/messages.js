(function () {
    const cfg = window.DM;
    if (!cfg) return;

    const $list = $('#dm-list');
    const $messages = $('#dm-messages');
    const activeId = cfg.activeId;

    /* ---------- helpers ---------- */

    function pad(n) {
        return String(n).padStart(2, '0');
    }

    // today -> 14:05, older -> 3 Jan
    function formatTime(iso) {
        const d = new Date(iso);
        if (d.toDateString() === new Date().toDateString()) {
            return pad(d.getHours()) + ':' + pad(d.getMinutes());
        }
        return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    }

    function stampTimes() {
        $('[data-time]').each(function () {
            $(this).text(formatTime($(this).attr('data-time')));
        });
    }

    function scrollToBottom() {
        if ($messages.length) {
            $messages.scrollTop($messages[0].scrollHeight);
        }
    }

    function avatarEl(person) {
        if (person.avatar) {
            return $('<img>', { class: 'dm-avatar', src: person.avatar, alt: '' });
        }
        return $('<span>', {
            class: 'dm-avatar dm-avatar-fallback',
            text: (person.name || '?').charAt(0).toUpperCase()
        });
    }

    // total of all unread badges in the list, shown in the header
    function refreshHeaderBadge() {
        let total = 0;
        $('.dm-unread').each(function () {
            if (!this.hidden) total += parseInt($(this).text(), 10) || 0;
        });
        $('#header-unread').text(total).prop('hidden', total === 0);
    }

    function markRead() {
        if (!activeId) return;
        $.post('/messages/read/' + activeId);
    }

    /* ---------- chat window ---------- */

    function addMessage(msg) {
        if (!$messages.length) return;
        if ($messages.find('[data-id="' + msg._id + '"]').length) return; // already shown

        $('#dm-no-messages').remove();

        const mine = msg.sender === cfg.meId;
        const row = $('<div>', { class: 'dm-msg ' + (mine ? 'mine' : 'theirs'), 'data-id': msg._id });

        const bubbleRow = $('<div>', { class: 'dm-bubble-row' });
        if (mine) {
            bubbleRow.append(
                $('<button>', { type: 'button', class: 'dm-delete', title: 'Delete message' })
                    .append($('<i>', { class: 'fa-regular fa-trash-can' }))
            );
        }

        bubbleRow.append($('<div>', { class: 'dm-bubble', text: msg.content }));
        row.append(bubbleRow);
        row.append($('<small>', {
            class: 'dm-msg-time',
            'data-time': msg.createdAt,
            text: formatTime(msg.createdAt)
        }));

        $messages.append(row);
        scrollToBottom();
    }

    function removeMessage(messageId) {
        if (!$messages.length) return;
        $messages.find('[data-id="' + messageId + '"]').remove();

        if (!$messages.find('.dm-msg').length && !$('#dm-no-messages').length) {
            $messages.append($('<p>', { id: 'dm-no-messages', class: 'dm-no-messages', text: 'No messages yet' }));
        }
    }

    /* ---------- conversation list ---------- */

    function buildItem(id, partner) {
        const item = $('<a>', { class: 'dm-item', href: '/messages/' + id, 'data-id': id });

        item.append(avatarEl(partner));

        const top = $('<div>', { class: 'dm-item-top' }).append(
            $('<strong>', { class: 'dm-item-name', text: partner.name }),
            $('<small>', { class: 'dm-item-time' })
        );

        const bottom = $('<div>', { class: 'dm-item-bottom' }).append(
            $('<span>', { class: 'dm-item-preview' }),
            $('<span>', { class: 'dm-unread', text: '0' }).prop('hidden', true)
        );

        item.append($('<div>', { class: 'dm-item-text' }).append(top, bottom));
        return item;
    }

    function updateList(payload) {
        const fromMe = payload.message.sender === cfg.meId;
        const partner = fromMe ? payload.recipient : payload.sender;

        let item = $list.find('.dm-item[data-id="' + payload.conversationId + '"]');

        if (!item.length) {
            item = buildItem(payload.conversationId, partner);
            $('#dm-empty-list').remove();
        }

        item.find('.dm-item-preview').text((fromMe ? 'You: ' : '') + payload.message.content);
        item.find('.dm-item-time')
            .attr('data-time', payload.message.createdAt)
            .text(formatTime(payload.message.createdAt));

        if (!fromMe && payload.conversationId !== activeId) {
            const badge = item.find('.dm-unread');
            badge.text((parseInt(badge.text(), 10) || 0) + 1).prop('hidden', false);
            item.addClass('unread');
        }

        $list.prepend(item); // newest conversation goes to the top
        refreshHeaderBadge();
    }

        // a message was deleted: fix the preview, the unread badge and the empty list note
    function updateListAfterDelete(payload) {
        const item = $list.find('.dm-item[data-id="' + payload.conversationId + '"]');
        if (!item.length) return;

        if (!payload.last) {
            item.remove();

            if (!$list.find('.dm-item').length && !$('#dm-empty-list').length) {
                $list.append($('<p>', {
                    id: 'dm-empty-list',
                    class: 'dm-empty-list',
                    text: 'No conversations yet. Search for someone above, or open a profile and press Message.'
                }));
            }
        } else {
            const fromMe = payload.last.sender === cfg.meId;

            item.find('.dm-item-preview').text((fromMe ? 'You: ' : '') + payload.last.content);
            item.find('.dm-item-time')
                .attr('data-time', payload.last.createdAt)
                .text(formatTime(payload.last.createdAt));
        }

        // I am the receiver and had not read it yet: one unread less
        if (payload.wasUnread && payload.senderId !== cfg.meId && payload.conversationId !== activeId) {
            const badge = item.find('.dm-unread');
            const left = Math.max(0, (parseInt(badge.text(), 10) || 0) - 1);

            badge.text(left).prop('hidden', left === 0);
            if (left === 0) item.removeClass('unread');
        }

        refreshHeaderBadge();
    }

    function applyDelete(payload) {
        if (payload.conversationId === activeId) {
            removeMessage(payload.messageId);
        }

        updateListAfterDelete(payload);
    }

    /* ---------- live messages ---------- */

    const socket = io('http://localhost:8000', { auth: { token: cfg.token } });

    socket.on('dm:new', function (payload) {
        updateList(payload);

        if (payload.conversationId === activeId) {
            addMessage(payload.message);

            if (payload.message.sender !== cfg.meId) {
                hideTyping();
                markRead();
            }
        }
    });

    /* ---------- typing indicator ---------- */

    let hideTypingTimer;
    let stopTypingTimer;
    let lastTypingSent = 0;

    function hideTyping() {
        clearTimeout(hideTypingTimer);
        $('#dm-typing').prop('hidden', true);
    }

    // the other person is typing
    socket.on('dm:typing', function (data) {
        if (data.conversationId !== activeId) return;

        if (data.typing) {
            $('#dm-typing').prop('hidden', false);
            scrollToBottom();

            // safety: hide it if the "stopped" signal never arrives
            clearTimeout(hideTypingTimer);
            hideTypingTimer = setTimeout(hideTyping, 4000);
        } else {
            hideTyping();
        }
    });

    function sendTyping(typing) {
        if (!activeId || !socket.connected) return;
        socket.emit('dm:typing', { conversationId: activeId, typing: typing });
    }

    function stopTyping() {
        clearTimeout(stopTypingTimer);

        if (lastTypingSent) {
            lastTypingSent = 0;
            sendTyping(false);
        }
    }

    // me typing: send "typing" every 2.5 seconds, and "stopped" after 2 seconds of silence
    $('#dm-input').on('input', function () {
        if (!$(this).val().trim()) {
            stopTyping();
            return;
        }

        const now = Date.now();

        if (now - lastTypingSent > 2500) {
            lastTypingSent = now;
            sendTyping(true);
        }

        clearTimeout(stopTypingTimer);
        stopTypingTimer = setTimeout(stopTyping, 2000);
    });

    socket.on('dm:deleted', applyDelete);

    // delete button on my own messages
    $messages.on('click', '.dm-delete', function () {
        const messageId = $(this).closest('.dm-msg').attr('data-id');

        if (!window.confirm('Delete this message for everyone?')) return;

        $.ajax({
            type: 'post',
            url: '/messages/delete/' + messageId,
            success: function (res) {
                applyDelete(res.data);
            },
            error: function () {
                new Noty({
                    theme: 'relax',
                    text: 'Message could not be deleted',
                    type: 'error',
                    layout: 'topRight',
                    timeout: 2000
                }).show();
            }
        });
    });

    socket.on('connect_error', function (err) {
        console.log('Message socket error:', err.message);
    });

    /* ---------- sending ---------- */

    $('#dm-form').on('submit', function (e) {
        e.preventDefault();

        const $input = $('#dm-input');
        const content = $input.val().trim();
        if (!content) return;

        $input.val('');
        stopTyping();

        $.ajax({
            type: 'post',
            url: '/messages/send',
            data: { conversationId: activeId, content: content },
            success: function (res) {
                addMessage(res.data.message);
                updateList(res.data);
            },
            error: function () {
                $input.val(content); // give the text back so nothing is lost
                new Noty({
                    theme: 'relax',
                    text: 'Message could not be sent',
                    type: 'error',
                    layout: 'topRight',
                    timeout: 2000
                }).show();
            }
        });
    });

    /* ---------- search people ---------- */

    let searchTimer;

    $('#dm-search').on('input', function () {
        clearTimeout(searchTimer);

        const q = $(this).val().trim();
        const $results = $('#dm-search-results');

        if (!q) {
            $results.empty().prop('hidden', true);
            return;
        }

        searchTimer = setTimeout(function () {
            $.get('/messages/search', { q: q }, function (res) {
                $results.empty();

                if (!res.data.users.length) {
                    $results.append($('<div>', { class: 'dm-search-empty', text: 'No users found' }));
                }

                res.data.users.forEach(function (u) {
                    $results.append(
                        $('<a>', { class: 'dm-result', href: '/messages/start/' + u._id }).append(
                            avatarEl(u),
                            $('<span>', { text: u.name })
                        )
                    );
                });

                $results.prop('hidden', false);
            });
        }, 250);
    });

    /* ---------- start ---------- */

    stampTimes();
    scrollToBottom();
    refreshHeaderBadge();
    $('#dm-input').trigger('focus');
})();