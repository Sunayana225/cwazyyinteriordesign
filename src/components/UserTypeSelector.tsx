'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Home, Users, Palette, Eye, Ruler } from 'lucide-react';

import type { UserRole as UserType } from '@/types/closet';
import { ROLE_WORKFLOWS } from '@/lib/userRoles';

interface UserTypeOption {
  type: UserType;
  icon: React.ComponentType<any>;
  color: string;
}

const userTypes: UserTypeOption[] = [
  {
    type: 'homeowner',
    icon: Home,
    color: 'bg-[#1c1917] border-[rgba(168,162,158,0.15)] hover:bg-[#292524] hover:border-[#c9a87c]'
  },
  {
    type: 'renter',
    icon: Users,
    color: 'bg-[#1c1917] border-[rgba(168,162,158,0.15)] hover:bg-[#292524] hover:border-[#c9a87c]'
  },
  {
    type: 'designer',
    icon: Palette,
    color: 'bg-[#1c1917] border-[rgba(168,162,158,0.15)] hover:bg-[#292524] hover:border-[#c9a87c]'
  },
  {
    type: 'architect',
    icon: Ruler,
    color: 'bg-[#1c1917] border-[rgba(168,162,158,0.15)] hover:bg-[#292524] hover:border-[#c9a87c]'
  },
  {
    type: 'browsing',
    icon: Eye,
    color: 'bg-[#1c1917] border-[rgba(168,162,158,0.15)] hover:bg-[#292524] hover:border-[#c9a87c]'
  }
];

export function UserTypeSelector() {
  const [selectedType, setSelectedType] = useState<UserType | null>(null);
  const router = useRouter();
  const navigation = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (navigation.current) clearTimeout(navigation.current); }, []);

  const handleSelection = (type: UserType) => {
    if (selectedType) return;
    setSelectedType(type);
    
    // Store user type in sessionStorage for later use
    try { sessionStorage.setItem('userType', type); sessionStorage.setItem('alveo-pending-role',type); } catch { /* Navigation still works without storage. */ }
    
    // Navigate to configure page after a brief delay
    navigation.current = setTimeout(() => {
      router.push(`/configure?mode=${type}`);
    }, 800);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {userTypes.map((option, index) => {
          const Icon = option.icon;
          const isSelected = selectedType === option.type;
          
          return (
            <motion.button
              key={option.type}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06, duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
              onClick={() => handleSelection(option.type)}
              aria-pressed={isSelected}
              className={`
                relative p-7 text-left border transition-all duration-300
                ${option.color}
                ${isSelected ? 'ring-1 ring-[#c9a87c] border-[#c9a87c]' : ''}
              `}
            >
              <div className="flex items-start gap-5">
                <div className="bg-[#0c0a09] p-3 border border-[rgba(168,162,158,0.1)]">
                  <Icon className="w-5 h-5 text-[#c9a87c]" />
                </div>
                
                <div className="flex-1">
                  <h3 className="font-serif text-2xl font-light text-[#fafaf9] mb-1.5 tracking-[-0.01em]">
                    {ROLE_WORKFLOWS[option.type].label}
                  </h3>
                  <p className="text-[#a8a29e] text-sm leading-relaxed">
                    {ROLE_WORKFLOWS[option.type].introduction}
                  </p>
                </div>
              </div>
              
              {isSelected && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute top-5 right-5 text-[#c9a87c]"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 20 20">
                    <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" fill="currentColor" fillRule="evenodd" clipRule="evenodd" />
                  </svg>
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>
      
      {selectedType && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-10 text-center"
        >
          <p className="text-[#a8a29e] text-[11px] uppercase tracking-[0.22em]">
            Taking you to your personalized configurator...
          </p>
        </motion.div>
      )}
    </div>
  );
}
