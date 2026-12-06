module FormComponents
  module TextField
    # Rails' text field, or another of its kind (helper: :email_field, …)
    #
    # With prefix: or suffix: (a text, or HTML) the input is in an input
    # group: one box with the text before or after the input, which can't be
    # edited and isn't sent, as a domain after a name or a currency before an
    # amount. The text describes the input (aria-describedby), and clicking
    # it focuses the input (the text field's controller).
    class Component < FormComponents::Field::Component
      self.extras = superclass.extras + %i[leading_icon corner_hint prefix suffix]

      # Inside the field at its start, e.g. "fas fa-envelope"
      option_reader :leading_icon
      # Next to the label, above the field
      option_reader :corner_hint
      # Before and after the input, in the same box
      option_reader :prefix
      option_reader :suffix

      attr_reader :helper

      # Options given as keywords count as options too
      def initialize(form, object, method, options = {}, helper: :text_field, **more)
        super(form, object, method, options.merge(more))
        @helper = helper
      end

      def input
        rails(helper, method, input_options(input_group? ? group_input_classes : text_field_classes))
      end

      def input_group?
        prefix.present? || suffix.present?
      end

      def addon_id(side) = "#{tag_id}_#{side}"

      # The errors, the description, then the prefix and the suffix
      def aria_described_by(id = tag_id)
        return super unless id == tag_id

        addons = %i[prefix suffix].select { |side| public_send(side).present? }.map { |side| addon_id(side) }
        [super, *addons].compact.join(" ").presence
      end

      def text_field_classes
        class_names("block w-full bg-white px-3 py-1.5 text-base text-gray-900 outline outline-1 -outline-offset-1 placeholder:text-gray-500 focus:outline focus:outline-2 focus:-outline-offset-1 sm:text-sm/6 auto-dark:bg-white/5 auto-dark:text-white auto-dark:placeholder:text-gray-400",
          corner_classes, LOCKED_CLASSES,
          {"focus:relative" => grouped?, "relative" => grouped? && has_error?},
          {"col-start-1 row-start-1 pl-10 pr-3" => leading_icon.present?},
          {"col-start-1 row-start-1 pr-3" => has_error?},
          {"outline-gray-300 focus:outline-primary-600 auto-dark:outline-white/10" => !has_error?},
          {"text-red-900 outline-red-300 placeholder:text-red-300 focus:outline-red-600 auto-dark:text-red-300 auto-dark:outline-red-500/50" => has_error?})
      end

      # The box around the addons and the input: its outline, background and
      # corners are the field's, and it shows the input's focus
      def group_classes
        class_names("flex outline outline-1 -outline-offset-1 focus-within:outline-2 focus-within:-outline-offset-1",
          corner_classes,
          {"mt-2" => !grouped?},
          {"focus-within:relative" => grouped?, "relative" => grouped? && has_error?},
          {"bg-white auto-dark:bg-white/5" => !locked?},
          {"cursor-default bg-gray-100 outline-dashed focus-within:outline-solid auto-dark:bg-transparent" => locked?},
          {"outline-gray-300 focus-within:outline-primary-600 auto-dark:outline-white/10" => !has_error?},
          {"outline-red-300 focus-within:outline-red-600 auto-dark:outline-red-500/50" => has_error?})
      end

      # The input in the box: without an outline or background of its own,
      # taking the width the addons leave
      def group_input_classes
        class_names("block w-full min-w-0 border-0 bg-transparent px-3 py-1.5 text-base focus:outline-none focus:ring-0 read-only:cursor-default sm:text-sm/6",
          {"col-start-1 row-start-1 pl-10 pr-3" => leading_icon.present?},
          {"col-start-1 row-start-1 pr-10 sm:pr-9" => has_error?},
          {"text-gray-900 placeholder:text-gray-500 auto-dark:text-white auto-dark:placeholder:text-gray-400" => !has_error?},
          {"text-red-900 placeholder:text-red-300 auto-dark:text-red-300" => has_error?})
      end

      # An addon: muted on a tint, on one line, cut off with an ellipsis when
      # there's no room (its whole text in its title), and parted from the
      # input by a line in the outline's colour
      def addon_classes(side)
        class_names("block min-w-0 shrink truncate whitespace-nowrap bg-gray-50 px-3 py-1.5 text-base text-gray-500 select-none sm:text-sm/6 auto-dark:bg-white/5 auto-dark:text-gray-400",
          corner_classes((side == :prefix) ? :left : :right),
          (side == :prefix) ? "border-r" : "border-l",
          {"border-gray-300 auto-dark:border-white/10" => !has_error?},
          {"border-red-300 auto-dark:border-red-500/50" => has_error?})
      end

      def addon(side)
        text = public_send(side)
        return if text.blank?

        tag.span(text, id: addon_id(side), class: addon_classes(side), title: helpers.strip_tags(text.to_s).strip.presence,
          data: {action: "click->form-components--text-field#focus"})
      end

      def group_data
        {controller: "form-components--text-field"}
      end
    end
  end
end
