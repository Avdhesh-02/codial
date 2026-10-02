// module.exports.chatSocket = function(socketServer){
//     let io = require('socket.io')(socketServer) ;

//     io.sockets.on('connection' ,function(socket){
//         console.log('new connection receive' ,socket.id) ;
//     })
// }

module.exports.chatSocket = function(socketServer) {

    const io = require('socket.io')(socketServer, {
        cors: {
            origin: 'http://localhost:5000',
            methods: ['GET', 'POST']
        }
    });

    io.sockets.on('connection', function(socket) {
        console.log('New connection received:', socket.id);

        socket.on('disconnect', function() {
            console.log('Socket disconnected:', socket.id);
        });

        // socket.on('disconnect', function(){
        //     console.log('socket disconnected...') ;
        // }); 

        socket.on('join_room' , function(data){
            console.log('joining data receives..' , data) ;

            socket.join(data.chatroom) ;
            io.in(data.chatroom).emit('user_joined' , data) ;
        });

        socket.on('send_message', function(data){
            io.in(data.chatroom).emit('receive_message',data) ;
        });

    });
    return io;
};