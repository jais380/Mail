document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);

  // Passes on the email id depending on the page view
  document.querySelector('#emails-view').addEventListener('click', function(event) {
    const mailElement = event.target.closest('.mail');
    
    if(mailElement) {
      if(currentMailbox == 'sent') {
        const emailId = mailElement.dataset.emailId; 
        console.log(emailId);
        load_sentEmailPage(emailId);
      }
      else {
        const emailId = mailElement.dataset.emailId; 
        console.log(emailId);
        load_emailPage(emailId);
      }
    }
  });

  // By default, load the inbox
  load_mailbox('inbox');
});

function compose_email() {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Clear out composition fields
  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';

  // Submit composition form
  document.querySelector('#compose-form').addEventListener('submit', function(event) {
    event.preventDefault();

    const recipients = document.querySelector('#compose-recipients').value;
    const subject = document.querySelector('#compose-subject').value;
    const body = document.querySelector('#compose-body').value; 

    fetch('/emails', {
      method: 'POST',

      body: JSON.stringify({
          recipients: recipients,
          subject: subject,
          body: body
      })
    })
    .then(response => response.json())
    .then(result => {
        // Print result
        console.log(result);
        load_mailbox('sent');
    })
    .catch(error => {
        console.log("Error:", error)
    });
  });
}


let currentMailbox = null;

function load_mailbox(mailbox) {

  currentMailbox = mailbox;

  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#email-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  // Display emails depending on the view
  function displayEmails() {
    fetch(`/emails/${mailbox}`)
    .then(response => response.json())
    .then(emails => {
      //print emails
      console.log(emails);
      emails.forEach(add_mail);
    });
  }

  displayEmails();

}


// Loads the email view for sent mails
function load_sentEmailPage(emails_id) {
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  fetch(`/emails/${emails_id}`)
  .then(response => response.json())
  .then(email => {
    // Print email
    console.log(email);

    // Creates email view
    emailPage = document.querySelector('#email-view');
  
    const displayText = `From: ${email.sender} <hr> To: ${email.recipients.join(', ')}`;
    
    emailPage.innerHTML = `
      <div class="page">
        <div>
            <h2>${displayText}</h2>
          <br>
          <h3 class="text-muted">${email.subject}</h3>
          <p class="text-muted">${email.body}</p>
        </div>
        <div class="con">
          <p class="timestamp">${email.timestamp}</p>
        </div>
      </div>
    `;

    // Mark email as read upon loading
    function markRead() {
      if(!email.read) {
        fetch(`/emails/${emails_id}`, {
          method: 'PUT',
          body: JSON.stringify({
              read: true
          })
        });
      }
    }

    markRead();
  });
}



// Loads the email view for emails except those in sent view
function load_emailPage(emails_id) {

  // Show email view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#email-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Fetches emails by their id
  fetch(`/emails/${emails_id}`)
  .then(response => response.json())
  .then(email => {
    // Print email
    console.log(email);

    emailPage = document.querySelector('#email-view');
  
    const displayText = `From: ${email.sender} <hr> To: ${email.recipients.join(', ')}`;
    
    // Display for archived and unarchived emails on the email view
    if(email.archived) {
      emailPage.innerHTML = `
        <div class="page">
          <div>
            <h2>${displayText}</h2>
            <br>
            <h3 class="text-muted">${email.subject}</h3>
            <p class="text-muted">${email.body}</p>
            <button class="archive">Unarchive</button>
            <button class="reply">Reply</button>
          </div>
          <div class="con">
            <p class="timestamp">${email.timestamp}</p>
          </div>
        </div>
        <div id="reply-view" style="display: none;"></div>
      `;
    } else {
      emailPage.innerHTML = `
        <div class="page">
          <div>
            <h2>${displayText}</h2>
            <br>
            <h3 class="text-muted">${email.subject}</h3>
            <p class="text-muted">${email.body}</p>
            <button class="archive">Archive</button>
            <button class="reply">Reply</button>
          </div>
          <div class="con">
            <p class="timestamp">${email.timestamp}</p>
          </div>
        </div>
        <div id="reply-view" style="display: none;"></div>
      `;
    }

    // Marks email as read
    function markRead() {
      if(!email.read) {
        fetch(`/emails/${emails_id}`, {
          method: 'PUT',
          body: JSON.stringify({
              read: true
          })
        });
      }
    }

    markRead();

    // Mark as archived or unarchived
    function markArchived() {
      const newStatus = !email.archived;

      fetch(`/emails/${emails_id}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          archived: newStatus 
        })
      })
      .then(() => load_mailbox('inbox'));
    }

    document.querySelector('.archive').addEventListener('click', () => {
      markArchived();
    });


    function emailReply() {

      replyView = document.querySelector('#reply-view');

      replyView.style.display = 'block';

      // Sets RE: to show email response
      let replySubject = email.subject;
      if (!replySubject.startsWith('RE: ')) {
          replySubject = 'RE: ' + replySubject;
      }

      // Displays email reponse form
      replyView.innerHTML = `
        <div>
          <div class="cont">
            <div><h3>Reply</h3></div>
            <div><button class="close">close</button></div>
          </div>
          <form id="reply-form" method="post" action="/emails">
              <div class="form-group">
                  Recipient <input disabled id="reply-recipients" class="form-control" value="${email.sender}">
              </div>
              <div class="form-group">
                  <textarea class="form-control" id="reply-subject">${replySubject}</textarea>
              </div>
              <textarea autofocus class="form-control" id="reply-body"></textarea>
              <input disabled class="form-control" value="On ${email.timestamp}, ${email.sender} wrote: ${email.body}">
              <button type="submit" class="btn btn-primary">Send</button>
          </form>
        </div>
      `;

      // Closes the email reply view
      document.querySelector('.close').onclick = () => {
        replyView = document.querySelector('#reply-view');

        replyView.style.display = 'none';
      }

      // Submits email response
      document.querySelector('#reply-form').addEventListener('submit', function(event) {
        event.preventDefault();

        const recipients = document.querySelector('#reply-recipients').value;
        const subject = document.querySelector('#reply-subject').value;
        const body = document.querySelector('#reply-body').value; 
        
        fetch('/emails', {
          method: 'POST',

          body: JSON.stringify({
              recipients: recipients,
              subject: subject,
              body: body
          })
        })
        .then(response => response.json())
        .then(result => {
            // Print result
            console.log(result);
            load_mailbox('sent');
        })
        .catch(error => {
            console.log("Error:", error)
        });
      });
    }

    document.querySelector('.reply').addEventListener('click', () => {
      emailReply();
    });
  });
}
  
// Creates a div for every email
function add_mail(contents) {
  const emailElement = document.createElement('div');
  emailElement.className = 'mail';
  // Notes down email id
  emailElement.dataset.emailId = contents.id;

  // Displays for read and unread emails
  if (contents.read) {
    emailElement.style.background = 'darkgrey';
    emailElement.style.color = 'white';
  }
  else {
    emailElement.style.background = 'white';
  }

  // Display for the individual emails
  emailElement.innerHTML = `
    <p>
      <span class="sender">${contents.sender}:</span> 
      <span class="subject">${contents.subject}</span>
    </p> 
    <p class="timestamp">${contents.timestamp}</p>
  `;

  document.querySelector('#emails-view').append(emailElement);
}