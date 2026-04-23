import React, { useContext, useState, useRef, useEffect } from 'react';
import { Collapse, IconButton, Tooltip } from '@mui/material';
import { ChevronUp, ChevronDown, Building2, Home, MapPin, Calculator, Users, House, ChevronRight, ChevronLeft } from 'lucide-react';
import { Context } from '../context/ContextData';

const ProjectInfoHeader = ({ data }) => {

  const context = useContext(Context);
  const headerData = data || context.headerData;

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const scrollRef = useRef(null);
  
  const toggleCollapse = () => setIsCollapsed(!isCollapsed);

  const labelsToLimit = ["Address", "Location", "Project Name"];

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB');
  };

  const infoItems = [
    { icon: <MapPin size={10} />, label: 'Location', value: headerData?.LOC || '—', color: '#3b82f6' },
    { icon: <Building2 size={10} />, label: 'Project Name', value: headerData?.PROJECT_NAME || '—', color: '#10b981' },
    { icon: <Building2 size={10} />, label: 'Creation Date', value: formatDate(headerData?.APPLICATION_DATE), color: '#10b981' },
    { icon: <Home size={10} />, label: 'Total Project Area', value: headerData?.TOTAL_PROJECT_AREA ? `${headerData.TOTAL_PROJECT_AREA} Acres` : '—', color: '#f59e0b' },
    { icon: <Calculator size={10} />, label: 'Project BuildUp Area', value: headerData?.PROJECT_BUILD_AREA ? `${headerData.PROJECT_BUILD_AREA} sq ft` : '—', color: '#ef4444' },
    { icon: <Building2 size={10} />, label: 'Total Saleable Area', value: headerData?.TOT_SALABLE_AREA || '—', color: '#10b981' },
    { icon: <Building2 size={10} />, label: 'Car Parking Area', value: headerData?.CAR_PARK_AREA || '—', color: '#10b981' },
    { icon: <Building2 size={10} />, label: 'Club House Area', value: headerData?.CLUB_HOUSE_AREA || '—', color: '#10b981' },
    { icon: <Building2 size={10} />, label: 'Total Super Built-up Area', value: headerData?.TOT_SPR_BUILT_AREA || '—', color: '#10b981' },
    { icon: <Home size={10} />, label: 'No. of Towers', value: headerData?.NUMBER_OF_TOWERS || '—', color: '#f59e0b' },
    { icon: <House size={10} />, label: 'No. of Flats', value: headerData?.NUMBER_OF_FLATS || '—', color: '#8b5cf6' },
    { icon: <Users size={10} />, label: 'Address', value: headerData?.ADDRESS || '—', color: '#8b5cf6' },
    // ADD THIS NEW ITEM BELOW: by vineeth on 10032026
    // { 
    //   icon: <Users size={10} />, 
    //   label: 'Assigned User', 
    //   value: headerData?.ASSIGNED_USR || '—', 
    //   color: '#f43f5e' // A pink/red color to distinguish it
    // },
  ];

  // Check scroll position to show/hide arrows
  const checkScrollPosition = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      
      // Show left arrow if scrolled more than 0
      setShowLeftArrow(scrollLeft > 10);
      
      // Show right arrow if not at the end
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  // Add scroll event listener
  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (scrollElement) {
      scrollElement.addEventListener('scroll', checkScrollPosition);
      // Initial check
      setTimeout(checkScrollPosition, 100);
      
      return () => {
        scrollElement.removeEventListener('scroll', checkScrollPosition);
      };
    }
  }, [isCollapsed]);

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({
        left: -200,
        behavior: 'smooth'
      });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({
        left: 200,
        behavior: 'smooth'
      });
    }
  };

  return (
    <div className="project-info-header">
      <div className="header-toggle" onClick={toggleCollapse}>
        <div className="toggle-content">
          <span className="toggle-title">Project Information</span>
          <IconButton size="small" className="toggle-button"
            onClick={e => { e.stopPropagation(); toggleCollapse(); }}>
            {isCollapsed ? <ChevronDown size={10} color="#666" /> : <ChevronUp size={10} color="#666" />}
          </IconButton>
        </div>
      </div>
      <Collapse in={!isCollapsed}>
        <div className="info-content">
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            {/* Left Arrow Button - Only show when scrolled right */}
            {showLeftArrow && (
              <IconButton 
                size="small" 
                onClick={scrollLeft}
                style={{
                  position: 'absolute',
                  left: 0,
                  backgroundColor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  border: '1px solid #e0e0e0',
                  zIndex: 10,
                  padding: '6px',
                  transition: 'all 0.2s ease'
                }}
              >
                <ChevronLeft size={16} color="#2563eb" />
              </IconButton>
            )}

            {/* Scrollable Container */}
            <div 
              ref={scrollRef}
              className="info-row-scroll"
              style={{
                overflowX: 'auto',
                scrollBehavior: 'smooth',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                paddingLeft: showLeftArrow ? '40px' : '0px',
                paddingRight: showRightArrow ? '40px' : '0px',
                transition: 'padding 0.2s ease'
              }}
            >
              {infoItems.map((item, index) => (
                <div key={index} className="info-chip">
                  <div className="info-chip-icon" style={{ color: item.color }}>
                    {item.icon}
                  </div>
                  <div>
                    <div className="info-chip-label">{item.label}</div>
                    <Tooltip title={item.value} arrow>
                      <div
                        className="info-chip-value"
                        style={labelsToLimit.includes(item.label)
                          ? { maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
                          : {}}
                      >
                        {item.value}
                      </div>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Right Arrow Button - Only show if more content to the right */}
            {showRightArrow && (
              <IconButton 
                size="small" 
                onClick={scrollRight}
                style={{
                  position: 'absolute',
                  right: 0,
                  backgroundColor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  border: '1px solid #e0e0e0',
                  zIndex: 10,
                  padding: '6px',
                  transition: 'all 0.2s ease'
                }}
              >
                <ChevronRight size={16} color="#2563eb" />
              </IconButton>
            )}
          </div>
        </div>
      </Collapse>
      
      {/* Hide scrollbar styles */}
      <style jsx>{`
        .info-row-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default ProjectInfoHeader;
