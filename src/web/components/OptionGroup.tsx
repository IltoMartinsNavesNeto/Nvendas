import { Icon, type IconName } from './Icon.tsx'

interface OptionGroupProps<Value extends string> {
  title: string
  name: string
  options: { value: Value; label: string; icon?: IconName }[]
  selectedValue: Value
  onChange: (value: Value) => void
}

export function OptionGroup<Value extends string>(props: OptionGroupProps<Value>) {
  const { title, name, options, selectedValue, onChange } = props
  return (
    <fieldset className="settingsGroup">
      <legend>{title}</legend>
      <div className="optionGroup">
        {options.map(({ value, label, icon }) => (
          <label key={value}>
            <input
              type="radio"
              className="visuallyHidden"
              name={name}
              checked={selectedValue === value}
              onChange={() => onChange(value)}
            />
            {icon && <Icon name={icon} />}
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
