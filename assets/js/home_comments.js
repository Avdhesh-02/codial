class PostComments {
    constructor(postId) {
        this.postId = postId;
        this.postContainer = $(`#post-${postId}`);
        this.form = $(`#post-${postId}-comments-form`);

        this.createComment();

        const self = this;
        $('.delete-comment-button', this.postContainer).each(function () {
            self.deleteComment($(this));
        });
    }

    createComment() {
        const self = this;
        this.form.submit(function (e) {
            e.preventDefault();
            const form = this;

            $.ajax({
                type: 'post',
                url: '/comments/create',
                data: $(form).serialize(),
                success: function (data) {
                    const newComment = self.newCommentDom(data.data.comment);
                    $(`#post-comments-${self.postId}`).append(newComment);
                    self.deleteComment($('.delete-comment-button', newComment));
                    new toggleLike($('.toggle-like-button', newComment));
                    form.reset();
                    new Noty({ theme: 'relax', text: 'Comment published!', type: 'success', layout: 'topRight', timeout: 1500 }).show();
                },
                error: function (err) {
                    console.log(err.responseText);
                }
            });
        });
    }

    newCommentDom(comment) {
        const escape = (value) => $('<div>').text(value).html();

        return $(`<li id="comment-${comment._id}">
            <p>
                <small><a class="delete-comment-button" href="/comments/destroy/${comment._id}">X</a></small>
                ${escape(comment.content)}
                <br>
                <small>${escape(comment.user.name)}</small>
                <br>
                <small>
                    <a class="toggle-like-button" data-likes="0" href="/likes/toggle/?id=${comment._id}&type=Comment">
                        <i class="fa-regular fa-heart"></i>
                        <span class="like-count">0</span>
                    </a>
                </small>
            </p>
        </li>`);
    }

    deleteComment(link) {
        link.click(function (e) {
            e.preventDefault();

            $.ajax({
                type: 'get',
                url: link.prop('href'),
                success: function (data) {
                    $(`#comment-${data.data.comment_id}`).remove();
                    new Noty({ theme: 'relax', text: 'Comment deleted', type: 'success', layout: 'topRight', timeout: 1500 }).show();
                },
                error: function (err) {
                    console.log(err.responseText);
                }
            });
        });
    }
}