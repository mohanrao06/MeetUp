import { useNavigate } from "react-router-dom";
import { Link2, ArrowRight } from "lucide-react";
import { useState } from "react";
export default function Join() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  function join(e) {
    e.preventDefault();
    let code = e.target.elements.code.value.trim();
    try {
      const link = new URL(code);
      if (link.origin === location.origin)
        code = link.pathname.slice(1).replace(/\/$/, "");
    } catch {
      /* plain code */
    }
    if (!/^(?!auth$|landing$|history$|home$)[\w-]{3,64}$/i.test(code))
      return setError("Enter a meeting code or a MeetUp link from this site.");
    navigate("/" + code);
  }
  return (
    <form onSubmit={join}>
      <div className="row">
        <label className="linkInput">
          <Link2 size={20} />
          <input
            name="code"
            aria-label="Meeting code or link"
            required
            placeholder="Meeting code or link"
          />
        </label>
        <button>
          Join <ArrowRight size={17} />
        </button>
      </div>
      <small role="alert">{error}</small>
    </form>
  );
}
