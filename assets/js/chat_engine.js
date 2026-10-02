class chatEngine{
    constructor(chatBoxId,userEmail){

        this.chatBox = $(`#${chatBoxId}`) ;
        this.userEmail = userEmail ;

        this.socket = io.connect('http://localhost:8000') ;

        if(this.userEmail){
            this.connectionHandler() ;
        }
    }

    connectionHandler(){
        let self = this ;

        this.socket.on('connect', function(){
            console.log('Connection established using Socket...') ;

            self.socket.emit('join_room' , {
                user_email : self.userEmail ,
                chatroom : 'codial'
            });

            self.socket.on('user_joined', function(data){
                console.log('user joined ..',data) ;
            });
        }) ;

        $('#send-message').click(function(){
            let msg = $('#chat-message-input').val() ;

            if(msg != ''){
                self.socket.emit('send_message',{
                    message : msg ,
                    user_email : self.userEmail ,
                    chatroom : 'codial'
                });
            }
        });

        self.socket.on('receive_message', function(data){
            let newMessage = $('<li>') ;
            let msgType = 'other-message' ;

            if(data.user_email == self.userEmail){
                msgType = 'self-message' ;
            }

            newMessage.append($('<span>',{
                'html' : data.message
            }));

            newMessage.append($('<sub>',{
                'html' : data.user_email
            }));

            newMessage.addClass(msgType);
            $('#chat-message-list').append(newMessage);

        });

    }
}