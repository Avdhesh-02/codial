{
    // Turn special characters into harmless text
    let escapeHtml = function (value) {
        return $('<div>').text(value ?? '').html();
    };

    let createPost = function(){
        let newPostForm = $('#new-post-form');
        newPostForm.submit(function(e){
            e.preventDefault();
            let formData = new FormData(newPostForm[0]);
            $.ajax({
                type : 'post',
                url : '/posts/create',
                data : formData,
                processData : false,
                contentType : false,

                success : function(data){
                    let newpost = newpostDom(data.data.post);
                    $('#post-list-container>ul').prepend(newpost);
                    new PostComments(data.data.post._id);
                    deletepost($('.delete-post-button', newpost));
                    new toggleLike($('.toggle-like-button', newpost));

                    newPostForm[0].reset();
                    $('#image-preview-container').hide();
                    $('#image-preview').removeAttr('src');

                    new Noty({
                        theme: 'relax',
                        text: data.message,
                        type: 'success',
                        layout: 'topCenter',
                        timeout: 2500
                    }).show();
                },

                error : function(err){
                    console.log('error');
                    new Noty({
                        theme: 'relax',
                        text: 'Error in creating post',
                        type: 'error',
                        layout: 'topCenter',
                        timeout: 2500
                    }).show();
                }
            });
        });
    }


    let newpostDom = function(post){
        return $(`<li id="post-${post._id}">

            <p>
                <small>
                    <a class="delete-post-button" href="/posts/destroy/${post._id}"> X </a>
                </small>
                ${escapeHtml(post.content)}
            </p>

            ${
                post.image ? `<img src="${post.image}" alt="Post image" class="post-image">`: ''
            }
            
            <br>
                <small>${escapeHtml(post.user.name)} </small>
            <br>
            <small>
                <a class="toggle-like-button" data-likes="${post.like.length}" href="/likes/toggle/?id=${post._id}&type=Post">
                    <i class="fa-regular fa-heart"></i>
                    <span class="like-count">${post.like.length}</span> Likes
                </a>
            </small>


            <div class="post-comments">
                <form id="post-${post._id}-comments-form" action="/comments/create" method="post">
                    <input type="text" name="content" placeholder="Comment Here..." required>
                    <input type="hidden" name="post" value="${post._id}">
                    <button type="submit"> Add Comment </button>
                </form>
            </div>

            <div class="post-comments-list">
                <ul id="post-comments-${post._id}"></ul>
            </div>
        </li>`);
    }

    let deletepost = function(deletelink){
        $(deletelink).click(function(e){
            e.preventDefault() ;

            $.ajax({
                type: 'get' ,
                url: $(deletelink).prop('href') ,
                success: function(data){
                    $(`#post-${data.data.post_id}`).remove() ;
                },
                error: function(err){
                    console.log(err.responseText) ;
                }
            }) ;
        }) ;
    }

    createPost() ;
}