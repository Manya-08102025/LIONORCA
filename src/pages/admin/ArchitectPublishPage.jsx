import { useState } from 'react'
import { MapPin, CheckCircle2, UserCheck, Plus, Trash2, Clock, Award, X } from 'lucide-react'
import ImageUploader from '../../components/admin/ImageUploader'
import CmsItemList from '../../components/admin/CmsItemList'
import { useSimpleCms } from '../../context/admin/SimpleCmsContext'

const createEmptyWorks = () => [
  { id: `work-${Date.now()}-1`, title: 'Exterior Elevation', image: '' },
  { id: `work-${Date.now()}-2`, title: 'Interior Living Space', image: '' },
  { id: `work-${Date.now()}-3`, title: 'Master Suite & Foyer', image: '' },
]

const createEmptyForm = () => ({
  id: null,
  createdAt: null,
  name: '',
  location: '',
  experience: '',
  specialization: '',
  signatureProject: '',
  bio: '',
  imageUrl: '',
  works: createEmptyWorks(),
})

export default function ArchitectPublishPage() {
  const { architects, publishArchitect, deleteArchitect } = useSimpleCms()

  const [formData, setFormData] = useState(createEmptyForm)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishedMessage, setPublishedMessage] = useState('')

  const isEditing = Boolean(formData.id)

  const handleWorkChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      works: prev.works.map((work, idx) =>
        idx === index ? { ...work, [field]: value } : work
      ),
    }))
  }

  const handleAddWork = () => {
    setFormData((prev) => ({
      ...prev,
      works: [
        ...prev.works,
        {
          id: `work-${Date.now()}-${prev.works.length + 1}`,
          title: '',
          image: '',
        },
      ],
    }))
  }

  const handleRemoveWork = (index) => {
    setFormData((prev) => ({
      ...prev,
      works: prev.works.filter((_, idx) => idx !== index),
    }))
  }

  const handleEditArchitect = (item) => {
    const existingWorks =
      Array.isArray(item.works) && item.works.length > 0
        ? item.works.map((w, idx) => ({
            id: w.id || `${item.id}-work-${idx + 1}`,
            title: typeof w === 'string' ? w : w.title || '',
            image: w.image?.asset?.url || w.image || w.url || '',
          }))
        : createEmptyWorks()

    setFormData({
      id: item.id,
      createdAt: item.created_at || item.createdAt || null,
      name: item.name || '',
      location: item.location || item.city || '',
      experience: item.experience || item.yearsExperience || '',
      specialization: item.specialization || item.style || '',
      signatureProject:
        item.signature_project || item.signatureProject || item.featuredProject || '',
      bio: item.bio || item.description || '',
      imageUrl: item.image_url || item.imageUrl || item.image || '',
      works: existingWorks,
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setFormData(createEmptyForm())
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.imageUrl) {
      alert('Please provide the Architect Name and Main Image.')
      return
    }

    setIsPublishing(true)
    await publishArchitect(formData)
    setIsPublishing(false)
    setPublishedMessage(
      isEditing
        ? 'Architect flashcard updated successfully!'
        : 'Architect flashcard published successfully to the website!'
    )

    setFormData(createEmptyForm())
    setTimeout(() => setPublishedMessage(''), 5000)
  }

  return (
    <div className="space-y-8 font-sans pb-16">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight">
            {isEditing ? 'Edit Architect Flashcard' : 'Add New Architect Flashcard'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1.5 font-normal">
            Configure every field displayed on the Architect card and profile modal.
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={handleCancelEdit}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <X size={14} />
            <span>Cancel Edit</span>
          </button>
        )}
      </div>

      {publishedMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-sm flex items-center gap-3 animate-fade-in">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span className="font-medium">{publishedMessage}</span>
        </div>
      )}

      {/* Full Architect Flashcard Editor */}
      <div className="bg-white rounded-2xl p-6 sm:p-10 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Architect Name & Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-2">
                Architect Name <span className="text-amber-700">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Ar. Rohit Saxena"
                className="w-full px-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-2">
                City / Location <span className="text-amber-700">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Indore, Central India"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                />
                <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Row 2: Experience & Specialty / Focus Subtitle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-2">
                Experience Line
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  placeholder="e.g. 12+ Years in Central India"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
                />
                <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-2">
                Specialty / Focus Subtitle <span className="text-amber-700">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                placeholder="e.g. Modern Minimalist & Courtyard Villas"
                className="w-full px-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
              />
            </div>
          </div>

          {/* Row 3: Main Architect / Studio Image */}
          <ImageUploader
            value={formData.imageUrl}
            onChange={(url) => setFormData({ ...formData, imageUrl: url })}
            label="Main Architect / Studio Image"
            hint="Upload or paste image URL (Portrait or Studio Slot)"
            defaultAspectId="4:5"
            aspectPresets={[
              { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
              { id: '3:4', label: '3:4 Portrait', ratio: 3 / 4 },
              { id: '1:1', label: '1:1 Square', ratio: 1 },
              { id: '16:9', label: '16:9 Landscape', ratio: 16 / 9 },
            ]}
          />

          {/* Row 4: Full Bio / Description */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-2">
              Full Bio / Design Description
            </label>
            <textarea
              rows={4}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Specialises in climate-responsive luxury residences with internal lightwells, passive cooling, and minimalist stone facades..."
              className="w-full px-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all leading-relaxed"
            />
          </div>

          {/* Row 5: Signature Project */}
          <div>
            <label className="block text-sm font-medium text-neutral-800 mb-2">
              Signature Project Title / Details
            </label>
            <div className="relative">
              <input
                type="text"
                value={formData.signatureProject}
                onChange={(e) =>
                  setFormData({ ...formData, signatureProject: e.target.value })
                }
                placeholder="e.g. The Courtyard Villa, Indore"
                className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 transition-all"
              />
              <Award size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
            </div>
          </div>

          {/* Row 6: Blueprint Concepts & Works */}
          <div className="space-y-4 pt-2 border-t border-neutral-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900">
                  Blueprint Concepts &amp; Works
                </h2>
                <p className="text-xs text-neutral-500">
                  Add labels and optional preview images shown inside the profile modal.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddWork}
                className="px-3.5 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Work Item</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {formData.works.map((work, idx) => (
                <div
                  key={work.id || idx}
                  className="p-4 rounded-2xl bg-neutral-50/80 border border-neutral-200/70 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Work #{idx + 1}
                    </span>
                    {formData.works.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveWork(idx)}
                        className="p-1 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Remove work item"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={work.title}
                    onChange={(e) => handleWorkChange(idx, 'title', e.target.value)}
                    placeholder={`e.g. Work ${idx + 1} Title`}
                    className="w-full px-3 py-2.5 rounded-xl text-xs bg-white border border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                  />

                  <ImageUploader
                    value={work.image}
                    onChange={(url) => handleWorkChange(idx, 'image', url)}
                    label="Work Preview"
                    hint="Optional (4:3)"
                    required={false}
                    defaultAspectId="4:3"
                    aspectPresets={[
                      { id: '4:3', label: '4:3 Work', ratio: 4 / 3 },
                      { id: '1:1', label: '1:1 Square', ratio: 1 },
                      { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
                    ]}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Action */}
          <div className="pt-2 flex items-center justify-end gap-3">
            {isEditing && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="px-6 py-4 rounded-xl text-sm font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isPublishing || !formData.name || !formData.imageUrl}
              className={`w-full sm:w-auto px-8 py-4 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-sm ${
                !formData.name || !formData.imageUrl
                  ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-white active:scale-98'
              }`}
            >
              <UserCheck size={17} />
              <span>
                {isPublishing
                  ? 'Saving...'
                  : isEditing
                  ? 'Save Changes'
                  : 'Publish Architect'}
              </span>
            </button>
          </div>
        </form>
      </div>

      <CmsItemList
        title="Published Architect Cards"
        emptyText="No custom architect cards published yet."
        items={architects}
        onEdit={handleEditArchitect}
        onDelete={deleteArchitect}
        getItemMeta={(item) => ({
          id: item.id,
          title: item.name,
          subtitle: [
            item.location || item.city,
            item.experience,
            item.specialization || item.style,
          ]
            .filter(Boolean)
            .join(' • '),
          image: item.image_url || item.imageUrl,
        })}
      />
    </div>
  )
}
