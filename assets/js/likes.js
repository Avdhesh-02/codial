// class toggleLike{
//     constructor(toggleElement){
//         this.toggler = toggleElement ;
//         this.toggleLike() ;
//     }

//     toggleLike(){
//         $(this.toggler).click(function(e){
//             e.preventDefault() ;
//             let self = this ;

//             $.ajax({
//                 type:'POST' ,
//                 url: $(self).attr('href'),
//             })
//             .done(function(data){
//                 let likeCount = parseInt($(self).attr('data-likes')) ;
//                 console.log(likeCount) ;

//                 if(data.data.deleted === true){
//                     likeCount -= 1 ;
//                 }else{
//                     likeCount += 1 ;
//                 }

//                 $(self).attr('data-likes', likeCount) ;
//                 $(self).html(`${likeCount} Likes`) ;
//             })
//             .fail(function(errData){
//                 console.log('error in completing the request') ;
//             });
//         });
//     }
// }

console.log("likes.js loaded");

class toggleLike {

    constructor(toggleElement) {
        this.toggler = toggleElement;
        this.toggleLike();
    }

    toggleLike() {

        $(this.toggler).click(function(e) {

            console.log("LIKE CLICKED");
            e.preventDefault();

            let self = this;

            $.ajax({
                type: 'POST',
                url: $(self).attr('href')
            })
            .done(function(data) {
                let likeCount = parseInt(
                    $(self).attr('data-likes'),
                    10
                );

                let heart = $(self).find('i');
                if (data.data.deleted === true){
                    likeCount--;

                    heart.removeClass('fa-solid');
                    heart.addClass('fa-regular');

                    $(self).removeClass('liked');
                } else {
                    likeCount++;

                    heart.removeClass('fa-regular');
                    heart.addClass('fa-solid');

                    $(self).addClass('liked');
                }

                $(self).attr('data-likes', likeCount);
                $(self).find('.like-count').text(likeCount);
            })
            .fail(function(errData) {
                console.log("AJAX FAILED");
                console.log(errData);
            });
        });
    }
}