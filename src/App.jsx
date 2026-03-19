import { useEffect, useMemo, useState } from 'react';
import html2pdf from 'html2pdf.js';
import './App.css';

const LOCAL_STORAGE_KEY = 'cv-builder-data-v1';

const initialData = {
  personal: {
    fullName: '',
    email: '',
    phone: '',
    title: 'Software Engineer',
    summary: '',
    location: '',
  },
  education: [{ school: '', year: '', degree: '' }],
  experience: [{ company: '', role: '', description: '' }],
  skills: [''],
  profileImage: '',
};

const templates = ['simple', 'modern', 'professional'];

function App() {
  const [data, setData] = useState(initialData);
  const [theme, setTheme] = useState('light');
  const [template, setTemplate] = useState('simple');
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setData((prev) => ({ ...prev, ...parsed.data }));
        if (parsed.theme) setTheme(parsed.theme);
        if (parsed.template) setTemplate(parsed.template);
      }
    } catch (e) {
      console.error('Could not parse saved CV data', e);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify({ data, theme, template })
    );
  }, [data, theme, template]);

  const handlePersonalChange = (field, value) => {
    setData((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        [field]: value,
      },
    }));
    setSubmitted(false);
  };

  const updateEducation = (index, field, value) => {
    setData((prev) => {
      const education = [...prev.education];
      education[index] = { ...education[index], [field]: value };
      return { ...prev, education };
    });
    setSubmitted(false);
  };

  const addEducation = () => {
    setData((prev) => ({
      ...prev,
      education: [...prev.education, { school: '', year: '', degree: '' }],
    }));
  };

  const removeEducation = (index) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const moveEducation = (index, direction) => {
    setData((prev) => {
      const education = [...prev.education];
      const newIndex = index + direction;
      if (newIndex < 0 || newIndex >= education.length) return prev;
      [education[index], education[newIndex]] = [education[newIndex], education[index]];
      return { ...prev, education };
    });
  };

  const updateExperience = (index, field, value) => {
    setData((prev) => {
      const experience = [...prev.experience];
      experience[index] = { ...experience[index], [field]: value };
      return { ...prev, experience };
    });
    setSubmitted(false);
  };

  const addExperience = () => {
    setData((prev) => ({
      ...prev,
      experience: [...prev.experience, { company: '', role: '', description: '' }],
    }));
  };

  const removeExperience = (index) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const moveExperience = (index, direction) => {
    setData((prev) => {
      const experience = [...prev.experience];
      const newIndex = index + direction;
      if (newIndex < 0 || newIndex >= experience.length) return prev;
      [experience[index], experience[newIndex]] = [experience[newIndex], experience[index]];
      return { ...prev, experience };
    });
  };

  const updateSkill = (index, value) => {
    setData((prev) => {
      const skills = [...prev.skills];
      skills[index] = value;
      return { ...prev, skills };
    });
    setSubmitted(false);
  };

  const addSkill = () => {
    setData((prev) => ({ ...prev, skills: [...prev.skills, ''] }));
  };

  const removeSkill = (index) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setData((prev) => ({ ...prev, profileImage: url }));
  };

  const validate = () => {
    const newErrors = {};
    const { personal, education, experience, skills } = data;
    if (!personal.fullName.trim()) newErrors.fullName = 'Required';
    if (!personal.email.trim()) newErrors.email = 'Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email))
      newErrors.email = 'Invalid email';
    if (!personal.phone.trim()) newErrors.phone = 'Required';
    if (!personal.summary.trim()) newErrors.summary = 'Required';

    education.forEach((ed, i) => {
      if (!ed.school.trim() || !ed.year.trim() || !ed.degree.trim()) {
        newErrors[`education-${i}`] = 'Complete all education fields';
      }
    });
    experience.forEach((ex, i) => {
      if (!ex.company.trim() || !ex.role.trim() || !ex.description.trim()) {
        newErrors[`experience-${i}`] = 'Complete all experience fields';
      }
    });
    if (!skills.length || skills.every((s) => !s.trim())) {
      newErrors.skills = 'Add at least one skill';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleDownload = () => {
    const element = document.getElementById('cv-preview');
    if (!element) return;
    html2pdf().from(element).set({
      margin: 0.2,
      filename: `${data.personal.fullName || 'cv'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
    }).save();
  };

  const completedPercent = useMemo(() => {
    let score = 0;
    const total = 12;
    const { personal, education, experience, skills } = data;
    if (personal.fullName.trim()) score += 1;
    if (personal.email.trim()) score += 1;
    if (personal.phone.trim()) score += 1;
    if (personal.summary.trim()) score += 1;
    if (personal.title.trim()) score += 1;
    if (education.length > 0 && education[0].school.trim()) score += 1;
    if (education.length > 0 && education[0].degree.trim()) score += 1;
    if (experience.length > 0 && experience[0].company.trim()) score += 1;
    if (experience.length > 0 && experience[0].role.trim()) score += 1;
    if (skills.some((s) => s.trim())) score += 1;
    if (data.profileImage) score += 1;
    if (personal.location.trim()) score += 1;
    return Math.round((score / total) * 100);
  }, [data]);

  const previewClass = template;

  return (
    <div className={`app-wrap ${theme}`}>
      <div className="container">
        <header className="header">
          <div>
            <p className="eyebrow">Advanced Resume Builder</p>
            <h1>Live CV Maker</h1>
            <p className="subtitle">Build, preview, customize, and download your CV instantly.</p>
          </div>
          <button className="theme-btn" onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}>
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
        </header>

        <div className="top-grid">
          <section className="form-card">
            <div className="section-title-row">
              <h2>CV Form</h2>
              <span className="badge">{completedPercent}% complete</span>
            </div>
            <div className="progress-wrap"><div className="progress-bar" style={{ width: `${completedPercent}%` }} /></div>

            <div className="form-group">
              <label>Full Name *</label>
              <input value={data.personal.fullName} onChange={(e) => handlePersonalChange('fullName', e.target.value)} placeholder="Jane Doe" />
              {errors.fullName && <small className="err">{errors.fullName}</small>}
            </div>
            <div className="two-grid">
              <div className="form-group"><label>Email *</label><input value={data.personal.email} onChange={(e) => handlePersonalChange('email', e.target.value)} placeholder="jane@mail.com" /><small className="err">{errors.email}</small></div>
              <div className="form-group"><label>Phone *</label><input value={data.personal.phone} onChange={(e) => handlePersonalChange('phone', e.target.value)} placeholder="+1 234 567 890" /><small className="err">{errors.phone}</small></div>
            </div>
            <div className="form-group"><label>Title</label><input value={data.personal.title} onChange={(e) => handlePersonalChange('title', e.target.value)} placeholder="Front-End Developer" /></div>
            <div className="form-group"><label>Location</label><input value={data.personal.location} onChange={(e) => handlePersonalChange('location', e.target.value)} placeholder="San Francisco, CA" /></div>
            <div className="form-group"><label>Summary *</label><textarea value={data.personal.summary} onChange={(e) => handlePersonalChange('summary', e.target.value)} placeholder="Short professional bio..."></textarea><small className="err">{errors.summary}</small></div>

            <div className="form-group">
              <label>Profile Image</label>
              <input type="file" accept="image/*" onChange={handleImageUpload} />
            </div>

            <div className="section-title-row"><h3>Education</h3><button className="small-btn" onClick={addEducation}>+ Add Education</button></div>
            {data.education.map((ed, i) => (
              <div key={i} className="card-subsection">
                <div className="row-head"><strong>Education #{i + 1}</strong><div>
                  <button className="tiny" onClick={() => moveEducation(i, -1)} disabled={i === 0}>↑</button>
                  <button className="tiny" onClick={() => moveEducation(i, 1)} disabled={i === data.education.length - 1}>↓</button>
                  <button className="tiny danger" onClick={() => removeEducation(i)} disabled={data.education.length === 1}>✕</button>
                </div></div>
                <div className="two-grid">
                  <div className="form-group"><label>School</label><input value={ed.school} onChange={(e) => updateEducation(i, 'school', e.target.value)} /></div>
                  <div className="form-group"><label>Year</label><input value={ed.year} onChange={(e) => updateEducation(i, 'year', e.target.value)} /></div>
                </div>
                <div className="form-group"><label>Degree</label><input value={ed.degree} onChange={(e) => updateEducation(i, 'degree', e.target.value)} /></div>
                {errors[`education-${i}`] && <small className="err">{errors[`education-${i}`]}</small>}
              </div>
            ))}

            <div className="section-title-row"><h3>Experience</h3><button className="small-btn" onClick={addExperience}>+ Add Experience</button></div>
            {data.experience.map((ex, i) => (
              <div key={i} className="card-subsection">
                <div className="row-head"><strong>Experience #{i + 1}</strong><div>
                  <button className="tiny" onClick={() => moveExperience(i, -1)} disabled={i === 0}>↑</button>
                  <button className="tiny" onClick={() => moveExperience(i, 1)} disabled={i === data.experience.length - 1}>↓</button>
                  <button className="tiny danger" onClick={() => removeExperience(i)} disabled={data.experience.length === 1}>✕</button>
                </div></div>
                <div className="form-group"><label>Company</label><input value={ex.company} onChange={(e) => updateExperience(i, 'company', e.target.value)} /></div>
                <div className="two-grid"><div className="form-group"><label>Role</label><input value={ex.role} onChange={(e) => updateExperience(i, 'role', e.target.value)} /></div><div className="form-group"><label>Duration</label><input value={ex.duration || ''} onChange={(e) => updateExperience(i, 'duration', e.target.value)} placeholder="2022 - Present" /></div></div>
                <div className="form-group"><label>Description</label><textarea value={ex.description} onChange={(e) => updateExperience(i, 'description', e.target.value)} rows={3} /></div>
                {errors[`experience-${i}`] && <small className="err">{errors[`experience-${i}`]}</small>}
              </div>
            ))}

            <div className="section-title-row"><h3>Skills</h3><button className="small-btn" onClick={addSkill}>+ Add Skill</button></div>
            {data.skills.map((skill, i) => (
              <div key={i} className="skill-row">
                <input value={skill} onChange={(e) => updateSkill(i, e.target.value)} placeholder="JavaScript" />
                <button className="tiny danger" onClick={() => removeSkill(i)} disabled={data.skills.length === 1}>✕</button>
              </div>
            ))}
            {errors.skills && <small className="err">{errors.skills}</small>}

            <div className="section-title-row">
              <h3>Template</h3>
              <select value={template} onChange={(e) => setTemplate(e.target.value)}>
                {templates.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>

            <div className="actions-row">
              <button className="primary" onClick={() => { setSubmitted(true); validate(); }}>Validate & Save</button>
              <button className="secondary" onClick={handleDownload}>Download PDF</button>
            </div>
            {submitted && Object.keys(errors).length === 0 && <p className="success">All required fields look good. Preview below is ready.</p>}
            {submitted && Object.keys(errors).length > 0 && <p className="err">There are validation errors above. Fix them before exporting.</p>}
          </section>

          <section className="preview-card">
            <div className="section-title-row"><h2>Live CV Preview</h2><span className="badge">{template} template</span></div>
            <div id="cv-preview" className={`cv-preview ${previewClass}`}>
              <div className="cv-header">
                <div>
                  <p className="cv-title">{data.personal.fullName || 'Your Name'}</p>
                  <p className="cv-subtitle">{data.personal.title || 'Your Career Title'}</p>
                  <p className="cv-location">{data.personal.location}</p>
                </div>
                {data.profileImage ? <img alt="Profile" src={data.profileImage} className="avatar" /> : <div className="avatar placeholder">Photo</div>}
              </div>
              <div className="cv-contact">
                <span>{data.personal.email || 'email@example.com'}</span>
                <span>{data.personal.phone || '+1 000 000 0000'}</span>
              </div>
              <div className="cv-block">
                <div className="block-heading">Summary</div>
                <p>{data.personal.summary || 'A strong, motivated professional...'}</p>
              </div>
              <div className="two-col">
                <div className="cv-block"><div className="block-heading">Education</div>{data.education.map((ed, i) => <div key={i}><strong>{ed.school || 'School Name'}</strong><div>{ed.degree || 'Degree'} · {ed.year || 'Year'}</div></div>)}</div>
                <div className="cv-block"><div className="block-heading">Experience</div>{data.experience.map((ex, i) => <div key={i}><strong>{ex.role || 'Role'}</strong><div>{ex.company || 'Company'}</div><p>{ex.description || 'Description of your contributions and achievements.'}</p></div>)}</div>
              </div>
              <div className="cv-block"><div className="block-heading">Skills</div><div className="skills-list">{data.skills.filter((s) => s.trim()).map((skill, i) => <span key={i}>{skill}</span>)}</div></div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;
