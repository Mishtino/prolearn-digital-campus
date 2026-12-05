export default function StudentRegistration(){
 return <section aria-labelledby="registration-title">
 <h2 id="registration-title">Register a student</h2>
 <p id="registration-notice" role="note">Registration is disabled until account invitation and recovery controls are verified. Do not enter real student information.</p>
 <form aria-describedby="registration-notice">
 <fieldset disabled>
 <legend>Institutional student account</legend>
 <p><label htmlFor="registration-email">Student email</label><br/><input id="registration-email" type="email" autoComplete="off" maxLength={254}/></p>
 <p><label htmlFor="registration-number">Student number</label><br/><input id="registration-number" pattern="[A-Z0-9-]{4,32}" maxLength={32}/></p>
 <button type="button" disabled>Register and invite</button>
 </fieldset>
 </form>
 </section>;
}
