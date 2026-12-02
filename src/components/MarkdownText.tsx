import React from 'react';

interface MarkdownTextProps {
  content: string;
  className?: string;
}

export default function MarkdownText({ content, className = '' }: MarkdownTextProps) {
  if (!content) return null;



  // Let's implement a clean parser that returns React nodes
  const renderNodes = (str: string) => {
    const elements: React.ReactNode[] = [];
    
    // Combined regex for images and links
    const regex = /(!\[([^\]]*)\]\(([^)]+)\))|(\[([^\]]+)\]\(([^)]+)\))/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      // Push text before match
      if (match.index > lastIndex) {
        elements.push(str.substring(lastIndex, match.index));
      }

      if (match[1]) {
        // Image match: ![alt](url)
        const alt = match[2];
        const url = match[3];
        elements.push(
          <span key={match.index} className="inline-block my-1 mx-0.5">
            <img
              src={url}
              alt={alt}
              className="max-h-24 rounded-lg border border-white/20 object-cover inline-block align-middle"
              loading="lazy"
            />
          </span>
        );
      } else if (match[4]) {
        // Link match: [text](url)
        const linkText = match[5];
        const url = match[6];
        elements.push(
          <a
            key={match.index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-indigo-300 underline hover:text-indigo-200 font-medium inline-flex items-center gap-0.5"
          >
            {linkText} ↗
          </a>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < str.length) {
      elements.push(str.substring(lastIndex));
    }

    return elements.length > 0 ? elements : str;
  };

  return <div className={`inline ${className}`}>{renderNodes(content)}</div>;
}
