export const caseStudySlug = (name) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const caseStudyHref = (name) => `#/case-study/${caseStudySlug(name)}`;
